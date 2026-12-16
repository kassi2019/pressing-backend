/**
 * =============================================================================
 * COMMANDES — logique métier de la réception (cahier §4.1, §5.5, écrans E03/E04)
 * =============================================================================
 * Création d'une commande, en UNE transaction :
 *   1. contrôles : agence autorisée, client du pressing, articles du catalogue ;
 *   2. prix copiés depuis le tarif en vigueur (RG-006), suppléments, remise
 *      (limite de l'utilisateur ou permission « remise exceptionnelle », RG-008) ;
 *   3. numéro unique PSC-MAR-2026-000125 (compteur par pressing/agence/année) ;
 *   4. un vêtement par pièce (« 3 chemises » = 3 vêtements), chacun avec son
 *      code court (MAR26-000125-01) et son QR Code ; un QR pour la commande ;
 *   5. historique de production (statut RECEIVED) et avance éventuelle.
 * Une clé d'idempotence (en-tête Idempotency-Key) évite la double création en
 * cas de double clic ou de réseau instable (§11.1).
 * =============================================================================
 */
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { verifierLimiteCommandes } from '../common/abonnement';
import { sessionOuverte } from '../common/caisse';
import { PRIORITE, STATUT_COMMANDE, STATUT_VETEMENT, TYPE_PAIEMENT } from '../common/constantes';
import { masquerTelephone, normaliserTelephone } from '../common/telephone';
import { exigerPressing, UtilisateurConnecte, verifierAccesAgence } from '../auth/utilisateur-connecte';
import { AnnulerCommandeDto, ArticleDto, CreerCommandeDto, RechercheCommandesDto } from './commandes.dto';

const PORTEE_CREATION = 'POST /commandes';
const TAILLE_PAGE = 25;

/** Arrondi monétaire à 2 décimales (les montants restent en DECIMAL(18,2) en base). */
const arrondir = (n: number) => Math.round(n * 100) / 100;

/** Jeton QR opaque : 32 caractères hexadécimaux aléatoires (RG-003, RG-005). */
const nouveauJeton = () => randomBytes(16).toString('hex');

/** Ligne calculée, avant création des vêtements. */
interface LigneCalculee {
  article: ArticleDto;
  typeVetementId: number | null;
  prestationId: number | null;
  libelle: string;
  prixUnitaire: number;
  circuit: string | null;
  /** Durée standard de la prestation (heures) */
  dureeHeures: number | null;
}

@Injectable()
export class CommandesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  // ===========================================================================
  // CRÉATION
  // ===========================================================================
  async creer(u: UtilisateurConnecte, dto: CreerCommandeDto, cleIdempotence?: string) {
    const pressingId = exigerPressing(u);
    const cle = this.cleValide(cleIdempotence);

    // Requête déjà traitée (double clic, nouvel essai après coupure réseau)
    if (cle) {
      const deja = await this.prisma.cleIdempotence.findUnique({ where: { pressingId_cle: { pressingId, cle } } });
      if (deja?.resultatId) return { commande: await this.detail(u, Number(deja.resultatId)), dejaCreee: true };
    }

    // --- 1. Contrôles ---
    verifierAccesAgence(u, dto.agenceId);
    const [pressing, agence, client, utilisateur] = await Promise.all([
      this.prisma.pressing.findUniqueOrThrow({ where: { id: pressingId } }),
      this.prisma.agence.findFirst({ where: { id: dto.agenceId, pressingId, actif: true } }),
      this.prisma.client.findFirst({ where: { id: dto.clientId, pressingId } }),
      this.prisma.utilisateur.findUniqueOrThrow({ where: { id: u.id }, select: { remiseMaxPct: true } }),
    ]);
    if (!agence) throw new BadRequestException('Agence inconnue ou désactivée');
    if (!client) throw new BadRequestException('Client introuvable');
    if (client.archive) throw new BadRequestException('Ce client est archivé : réactivez sa fiche avant de créer une commande');
    await verifierLimiteCommandes(this.prisma, pressingId); // formule d'abonnement (commandes par mois)

    // --- 2. Prix ---
    const lignes = await this.calculerLignes(u, pressingId, dto.articles);
    const sousTotal = arrondir(lignes.reduce((s, l) => s + l.prixUnitaire * l.article.quantite, 0));

    const idsSupplements = [...new Set(dto.supplementIds ?? [])];
    const supplements = idsSupplements.length
      ? await this.prisma.supplement.findMany({ where: { pressingId, actif: true, id: { in: idsSupplements } } })
      : [];
    if (supplements.length !== idsSupplements.length) throw new BadRequestException('Supplément inconnu ou désactivé');
    const lignesSupplements = supplements.map((s) => ({
      supplementId: s.id,
      libelle: s.type === 'POURCENTAGE' ? `${s.nom} (${Number(s.valeur)} %)` : s.nom,
      montant: s.type === 'POURCENTAGE' ? arrondir((sousTotal * Number(s.valeur)) / 100) : Number(s.valeur),
    }));
    const montantSupplements = arrondir(lignesSupplements.reduce((s, l) => s + l.montant, 0));

    const remise = arrondir(dto.remise ?? 0);
    const base = arrondir(sousTotal + montantSupplements);
    if (remise > 0) this.verifierRemise(u, remise, base, Number(utilisateur.remiseMaxPct), dto.motifRemise);
    const montantTotal = arrondir(base - remise);

    // --- Avance ---
    const avance = dto.avance && dto.avance.montant > 0 ? { ...dto.avance, montant: arrondir(dto.avance.montant) } : null;
    if (avance) {
      if (!u.permissions.includes(PERMISSIONS.CAISSE_ENCAISSER.code)) {
        throw new ForbiddenException("Vous n'avez pas le droit d'encaisser : laissez l'avance à 0, la caisse encaissera.");
      }
      if (avance.montant > montantTotal) {
        throw new BadRequestException('Le montant payé ne peut pas dépasser le total de la commande (RG-007)');
      }
      if (avance.montantRecu != null && (avance.moyen !== 'ESPECES' || avance.montantRecu < avance.montant)) {
        throw new BadRequestException("Montant reçu incohérent : il ne concerne que les espèces et doit couvrir l'avance");
      }
    }

    // --- Date prévue de retrait ---
    const maintenant = new Date();
    let retraitPrevuLe: Date;
    if (dto.retraitPrevuLe) {
      retraitPrevuLe = new Date(dto.retraitPrevuLe);
      const debutJour = new Date(maintenant);
      debutJour.setUTCHours(0, 0, 0, 0);
      if (retraitPrevuLe < debutJour) throw new BadRequestException('La date de retrait ne peut pas être dans le passé');
    } else {
      retraitPrevuLe = new Date(maintenant.getTime() + this.delaiHeures(pressing, dto.priorite, lignes) * 3_600_000);
    }

    // --- 3 à 5. Enregistrement ---
    const annee = maintenant.getUTCFullYear();
    let commandeId: number;
    try {
      commandeId = await this.prisma.$transaction(
        async (tx) => {
          if (cle) await tx.cleIdempotence.create({ data: { pressingId, cle, portee: PORTEE_CREATION } });

          const sequence = await this.prochainNumero(tx, pressingId, agence.id, annee);
          const numeroCourt = String(sequence).padStart(6, '0');
          const numero = `${pressing.code}-${agence.code}-${annee}-${numeroCourt}`;
          const prefixeVetement = `${agence.code}${String(annee).slice(-2)}-${numeroCourt}`;

          // Un vêtement par pièce
          let rang = 0;
          const vetements = lignes.flatMap((l) =>
            Array.from({ length: l.article.quantite }, () => {
              rang += 1;
              return {
                pressingId,
                code: `${prefixeVetement}-${String(rang).padStart(2, '0')}`,
                typeVetementId: l.typeVetementId,
                prestationId: l.prestationId,
                libelle: l.libelle,
                quantite: 1,
                prixUnitaire: l.prixUnitaire,
                montantLigne: l.prixUnitaire,
                couleur: l.article.couleur?.trim() || null,
                marque: l.article.marque?.trim() || null,
                taille: l.article.taille?.trim() || null,
                observations: l.article.observations?.trim() || null,
                defauts: l.article.defauts?.trim() || null,
                circuit: l.circuit,
                statut: STATUT_VETEMENT.RECEIVED,
              };
            }),
          );

          const montantPaye = avance?.montant ?? 0;
          const commande = await tx.commande.create({
            data: {
              pressingId,
              agenceId: agence.id,
              clientId: client.id,
              numero,
              deposeLe: maintenant,
              retraitPrevuLe,
              priorite: dto.priorite,
              statut: STATUT_COMMANDE.RECEIVED,
              sousTotal,
              montantSupplements,
              montantRemise: remise,
              motifRemise: remise > 0 ? dto.motifRemise!.trim() : null,
              montantTotal,
              montantPaye,
              solde: arrondir(montantTotal - montantPaye),
              observations: dto.observations?.trim() || null,
              creeParId: u.id,
              vetements: { create: vetements },
              supplements: { create: lignesSupplements.map((s) => ({ ...s, pressingId })) },
            },
            select: { id: true, vetements: { select: { id: true } } },
          });

          // QR Codes : un pour la commande, un par vêtement (jetons opaques)
          await tx.qrCode.createMany({
            data: [
              { pressingId, commandeId: commande.id, type: 'COMMANDE', jeton: nouveauJeton() },
              ...commande.vetements.map((v) => ({ pressingId, vetementId: v.id, type: 'VETEMENT', jeton: nouveauJeton() })),
            ],
          });

          // Historique de production : chaque vêtement entre au statut « Réceptionné »
          await tx.evenementProduction.createMany({
            data: commande.vetements.map((v) => ({
              pressingId,
              vetementId: v.id,
              utilisateurId: u.id,
              agenceId: agence.id,
              ancienStatut: null,
              nouveauStatut: STATUT_VETEMENT.RECEIVED,
              source: 'MANUEL',
              commentaire: 'Réception',
            })),
          });

          if (avance) {
            // Session de caisse ouverte automatiquement si besoin (clôture du soir)
            const sessionCaisseId = await sessionOuverte(tx, pressingId, agence.id, u.id);
            await tx.paiement.create({
              data: {
                pressingId,
                commandeId: commande.id,
                sessionCaisseId,
                type: TYPE_PAIEMENT.PAIEMENT,
                montant: avance.montant,
                moyen: avance.moyen,
                reference: avance.reference?.trim() || null,
                montantRecu: avance.moyen === 'ESPECES' && avance.montantRecu ? avance.montantRecu : null,
                recuParId: u.id,
              },
            });
          }

          if (cle) {
            await tx.cleIdempotence.update({
              where: { pressingId_cle: { pressingId, cle } },
              data: { resultatId: String(commande.id) },
            });
          }
          return commande.id;
        },
        { timeout: 20_000 },
      );
    } catch (erreur) {
      // Même clé envoyée deux fois en même temps : la seconde renvoie la première commande
      if (cle && erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === 'P2002') {
        const deja = await this.prisma.cleIdempotence.findUnique({ where: { pressingId_cle: { pressingId, cle } } });
        if (deja?.resultatId) return { commande: await this.detail(u, Number(deja.resultatId)), dejaCreee: true };
        throw new ConflictException('Cette commande est déjà en cours d’enregistrement. Patientez puis actualisez.');
      }
      throw erreur;
    }

    const commande = await this.detail(u, commandeId);
    await this.audit.enregistrer({
      pressingId, utilisateurId: u.id, action: 'CREATION', entite: 'Commande', entiteId: commandeId,
      details: { numero: commande.numero, total: montantTotal, remise, avance: avance?.montant ?? 0, vetements: commande.vetements.length },
    });
    return { commande, dejaCreee: false };
  }

  /** Prix de chaque ligne : tarif en vigueur, ou prix libre si autorisé. */
  private async calculerLignes(u: UtilisateurConnecte, pressingId: number, articles: ArticleDto[]): Promise<LigneCalculee[]> {
    const idsTypes = [...new Set(articles.map((a) => a.typeVetementId).filter((x): x is number => !!x))];
    const idsPrestations = [...new Set(articles.map((a) => a.prestationId).filter((x): x is number => !!x))];
    const [types, prestations, tarifs] = await Promise.all([
      this.prisma.typeVetement.findMany({ where: { pressingId, actif: true, id: { in: idsTypes } } }),
      this.prisma.prestation.findMany({ where: { pressingId, actif: true, id: { in: idsPrestations } } }),
      this.prisma.tarif.findMany({
        where: { pressingId, valideJusquAu: null, typeVetementId: { in: idsTypes }, prestationId: { in: idsPrestations } },
      }),
    ]);
    const type = new Map(types.map((t) => [t.id, t]));
    const prestation = new Map(prestations.map((p) => [p.id, p]));
    const articleLibreAutorise = u.permissions.includes(PERMISSIONS.COMMANDES_ARTICLE_LIBRE.code);

    return articles.map((a, i) => {
      const n = `Ligne ${i + 1}`;
      const t = a.typeVetementId ? type.get(a.typeVetementId) : undefined;
      const p = a.prestationId ? prestation.get(a.prestationId) : undefined;
      if (a.typeVetementId && !t) throw new BadRequestException(`${n} : type de vêtement inconnu ou désactivé`);
      if (a.prestationId && !p) throw new BadRequestException(`${n} : prestation inconnue ou désactivée`);
      const variante = a.variante?.trim() || null;

      // Article du catalogue
      if (t && p && a.prixUnitaire === undefined) {
        const tarif = tarifs.find((x) => x.typeVetementId === t.id && x.prestationId === p.id && (x.variante ?? null) === variante);
        if (!tarif) throw new BadRequestException(`${n} : aucun tarif pour « ${t.nom} — ${p.nom}${variante ? ` (${variante})` : ''} »`);
        return {
          article: a,
          typeVetementId: t.id,
          prestationId: p.id,
          libelle: `${t.nom} — ${p.nom}${variante ? ` (${variante})` : ''}`,
          prixUnitaire: Number(tarif.prix),
          circuit: p.circuit,
          dureeHeures: p.dureeDefautHeures,
        };
      }

      // Article hors catalogue ou prix libre (§4.1 : « si son rôle le permet »)
      if (!articleLibreAutorise) {
        throw new ForbiddenException(`${n} : choisissez un vêtement et une prestation du catalogue (prix libre non autorisé pour votre profil)`);
      }
      const libelle = a.libelle?.trim() || (t && p ? `${t.nom} — ${p.nom}` : '');
      if (!libelle) throw new BadRequestException(`${n} : indiquez le nom de l'article`);
      if (a.prixUnitaire === undefined) throw new BadRequestException(`${n} : indiquez le prix de l'article`);
      return {
        article: a,
        typeVetementId: t?.id ?? null,
        prestationId: p?.id ?? null,
        libelle,
        prixUnitaire: arrondir(a.prixUnitaire),
        circuit: p?.circuit ?? null,
        dureeHeures: p?.dureeDefautHeures ?? null,
      };
    });
  }

  /**
   * Remise (RG-008) : motif toujours obligatoire. Sans la permission
   * « remise exceptionnelle », elle est limitée au pourcentage de l'utilisateur.
   */
  private verifierRemise(u: UtilisateurConnecte, remise: number, base: number, pctMax: number, motif?: string) {
    if (!motif?.trim()) throw new BadRequestException('Indiquez le motif de la remise');
    if (remise > base) throw new BadRequestException('La remise ne peut pas dépasser le montant de la commande');
    if (u.permissions.includes(PERMISSIONS.COMMANDES_REMISE.code)) return;
    const plafond = arrondir((base * pctMax) / 100);
    if (remise > plafond) {
      throw new ForbiddenException(
        pctMax > 0
          ? `Remise limitée à ${pctMax} % pour votre profil (${plafond} maximum). Demandez au gérant.`
          : "Votre profil ne permet pas d'accorder de remise. Demandez au gérant.",
      );
    }
  }

  /** Délai par défaut : express = délai express ; normal = le plus long entre le délai du pressing et celui des prestations. */
  private delaiHeures(pressing: { delaiNormalHeures: number; delaiExpressHeures: number }, priorite: string, lignes: LigneCalculee[]) {
    if (priorite === PRIORITE.EXPRESS) return pressing.delaiExpressHeures;
    return Math.max(pressing.delaiNormalHeures, ...lignes.map((l) => l.dureeHeures ?? 0));
  }

  /**
   * Numéro suivant pour (pressing, agence, année). MERGE … HOLDLOCK verrouille
   * la ligne du compteur jusqu'à la fin de la transaction : deux réceptions
   * simultanées ne peuvent pas obtenir le même numéro (RG-003).
   */
  private async prochainNumero(tx: Prisma.TransactionClient, pressingId: number, agenceId: number, annee: number) {
    const lignes = await tx.$queryRaw<{ dernier_numero: number }[]>`
      MERGE [dbo].[compteurs_commandes] WITH (HOLDLOCK) AS c
      USING (SELECT ${pressingId} AS pressing_id, ${agenceId} AS agence_id, ${annee} AS annee) AS s
        ON c.pressing_id = s.pressing_id AND c.agence_id = s.agence_id AND c.annee = s.annee
      WHEN MATCHED THEN UPDATE SET dernier_numero = c.dernier_numero + 1
      WHEN NOT MATCHED THEN INSERT (pressing_id, agence_id, annee, dernier_numero) VALUES (s.pressing_id, s.agence_id, s.annee, 1)
      OUTPUT inserted.dernier_numero;`;
    return lignes[0].dernier_numero;
  }

  private cleValide(cle?: string) {
    if (!cle) return null;
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(cle)) throw new BadRequestException("Clé d'idempotence invalide");
    return cle;
  }

  // ===========================================================================
  // CONSULTATION
  // ===========================================================================
  async rechercher(u: UtilisateurConnecte, f: RechercheCommandesDto) {
    const pressingId = exigerPressing(u);
    if (f.agenceId) verifierAccesAgence(u, f.agenceId);
    const where: Prisma.CommandeWhereInput = {
      pressingId,
      agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds },
    };
    if (f.statut === 'EN_COURS') {
      where.statut = { in: [STATUT_COMMANDE.RECEIVED, STATUT_COMMANDE.IN_PROGRESS, STATUT_COMMANDE.READY, STATUT_COMMANDE.PARTIALLY_DELIVERED] };
    } else if (f.statut === 'EN_RETARD') {
      where.statut = { in: [STATUT_COMMANDE.RECEIVED, STATUT_COMMANDE.IN_PROGRESS] };
      where.retraitPrevuLe = { lt: new Date() };
    } else if (f.statut === 'A_RETIRER') {
      // Retrait (E09) : au moins un vêtement prêt, commande ni annulée ni entièrement remise
      where.statut = { notIn: [STATUT_COMMANDE.CANCELLED, STATUT_COMMANDE.DELIVERED] };
      where.vetements = { some: { statut: STATUT_VETEMENT.READY } };
    } else if (f.statut === 'SOLDE_DU') {
      where.statut = { not: STATUT_COMMANDE.CANCELLED };
      where.solde = { gt: 0 };
    } else if (f.statut) {
      where.statut = f.statut;
    }
    if (f.du || f.au) {
      const au = f.au ? new Date(f.au) : undefined;
      if (au) au.setUTCHours(23, 59, 59, 999);
      where.deposeLe = { gte: f.du ? new Date(f.du) : undefined, lte: au };
    }
    const texte = f.recherche?.trim();
    if (texte) {
      const chiffres = normaliserTelephone(texte);
      where.OR = [
        { numero: { contains: texte } },
        { client: { nomComplet: { contains: texte } } },
        { vetements: { some: { code: { contains: texte } } } },
        ...(chiffres.length >= 4 ? [{ client: { telephone: { contains: chiffres } } }] : []),
      ];
    }
    const page = f.page ?? 1;
    const [total, elements] = await Promise.all([
      this.prisma.commande.count({ where }),
      this.prisma.commande.findMany({
        where,
        orderBy: { deposeLe: 'desc' },
        skip: (page - 1) * TAILLE_PAGE,
        take: TAILLE_PAGE,
        select: {
          id: true, numero: true, deposeLe: true, retraitPrevuLe: true, priorite: true, statut: true,
          montantTotal: true, montantPaye: true, solde: true,
          client: { select: { id: true, nomComplet: true, telephone: true } },
          agence: { select: { id: true, nom: true } },
          _count: { select: { vetements: true } },
        },
      }),
    ]);
    // Nombre de vêtements prêts par commande (retrait, caisse)
    const prets = elements.length
      ? await this.prisma.vetement.groupBy({
          by: ['commandeId'],
          where: { pressingId, commandeId: { in: elements.map((e) => e.id) }, statut: STATUT_VETEMENT.READY },
          _count: true,
        })
      : [];
    const nbPrets = new Map(prets.map((p) => [p.commandeId, p._count]));
    return { elements: elements.map((e) => ({ ...e, vetementsPrets: nbPrets.get(e.id) ?? 0 })), total, page, taille: TAILLE_PAGE };
  }

  /** Dossier complet d'une commande (écran E04, ticket, étiquettes). */
  async detail(u: UtilisateurConnecte, id: number) {
    const pressingId = exigerPressing(u);
    const c = await this.prisma.commande.findFirst({
      where: { id, pressingId },
      include: {
        agence: { select: { id: true, code: true, nom: true, adresse: true, telephone: true, demiFeuilleDisponible: true } },
        client: { select: { id: true, nomComplet: true, telephone: true } },
        creePar: { select: { matricule: true, nom: true, prenoms: true } },
        pressing: { select: { nom: true, telephone: true, adresse: true, logoUrl: true, enteteTicket: true, piedTicket: true, conditionsTicket: true, devise: true, retraitPartielAutorise: true, typeImprimante: true } },
        supplements: { select: { id: true, libelle: true, montant: true } },
        qrCodes: { where: { actif: true }, select: { jeton: true } },
        vetements: {
          orderBy: { code: 'asc' },
          include: {
            qrCodes: { where: { actif: true }, select: { jeton: true } },
            typeVetement: { select: { nom: true } },
            prestation: { select: { nom: true } },
          },
        },
        paiements: {
          orderBy: { payeLe: 'asc' },
          include: { recuPar: { select: { matricule: true, nom: true, prenoms: true } } },
        },
        retraits: {
          orderBy: { remisLe: 'asc' },
          include: {
            remisPar: { select: { matricule: true, nom: true, prenoms: true } },
            vetements: { orderBy: { code: 'asc' }, select: { id: true, code: true, libelle: true, couleur: true } },
            paiement: { select: { id: true, montant: true, moyen: true, montantRecu: true } },
          },
        },
        reclamations: {
          orderBy: { creeLe: 'desc' },
          select: { id: true, type: true, statut: true, creeLe: true, vetement: { select: { code: true } } },
        },
      },
    });
    if (!c) throw new NotFoundException('Commande introuvable');
    if (!u.agenceIds.includes(c.agenceId)) throw new ForbiddenException("Cette commande appartient à une agence à laquelle vous n'avez pas accès.");

    const evenements = await this.prisma.evenementProduction.findMany({
      where: { pressingId, vetement: { commandeId: id } },
      orderBy: { survenuLe: 'desc' },
      take: 200,
      include: {
        vetement: { select: { code: true } },
        utilisateur: { select: { matricule: true, nom: true, prenoms: true } },
      },
    });
    const impressions = await this.prisma.impression.groupBy({
      by: ['typeDocument'],
      where: { pressingId, commandeId: id, statut: 'IMPRIME' },
      _count: true,
    });

    const { qrCodes, vetements, client, ...reste } = c;
    return {
      ...reste,
      jeton: qrCodes[0]?.jeton ?? null,
      client: { ...client, telephoneMasque: masquerTelephone(client.telephone) },
      vetements: vetements.map(({ qrCodes: qr, ...v }) => ({ ...v, jeton: qr[0]?.jeton ?? null })),
      evenements,
      impressions: Object.fromEntries(impressions.map((i) => [i.typeDocument, i._count])),
    };
  }

  /** Résout un QR Code scanné : commande ou vêtement (§4.2, test T03/T04). */
  async resoudreQr(u: UtilisateurConnecte, jeton: string) {
    const pressingId = exigerPressing(u);
    const valeur = jeton.trim().toLowerCase();
    if (!/^[0-9a-f]{32}$/.test(valeur)) throw new BadRequestException('QR Code non reconnu');
    const qr = await this.prisma.qrCode.findUnique({
      where: { jeton: valeur },
      include: {
        commande: { select: { id: true, numero: true, agenceId: true } },
        vetement: { select: { id: true, code: true, commande: { select: { id: true, numero: true, agenceId: true } } } },
      },
    });
    // Un QR d'un autre pressing est traité comme inconnu (aucune fuite d'information)
    if (!qr || qr.pressingId !== pressingId) throw new NotFoundException('QR Code inconnu');
    if (!qr.actif) throw new BadRequestException('Ce QR Code a été désactivé (étiquette remplacée)');
    const commande = qr.commande ?? qr.vetement!.commande;
    if (!u.agenceIds.includes(commande.agenceId)) throw new ForbiddenException("Ce QR Code appartient à une agence à laquelle vous n'avez pas accès.");
    return {
      type: qr.type,
      commandeId: commande.id,
      numero: commande.numero,
      vetementId: qr.vetement?.id ?? null,
      codeVetement: qr.vetement?.code ?? null,
    };
  }

  // ===========================================================================
  // ANNULATION
  // ===========================================================================
  /**
   * Annulation (RG-008 : motif + permission). Possible tant qu'aucun vêtement
   * n'est entré en production et qu'aucun paiement n'est enregistré (sinon
   * rembourser d'abord en caisse).
   */
  async annuler(u: UtilisateurConnecte, id: number, dto: AnnulerCommandeDto) {
    const pressingId = exigerPressing(u);
    const c = await this.prisma.commande.findFirst({ where: { id, pressingId }, include: { vetements: { select: { id: true, statut: true } } } });
    if (!c) throw new NotFoundException('Commande introuvable');
    verifierAccesAgence(u, c.agenceId);
    if (c.statut === STATUT_COMMANDE.CANCELLED) throw new BadRequestException('Commande déjà annulée');
    if (c.vetements.some((v) => v.statut !== STATUT_VETEMENT.RECEIVED)) {
      throw new BadRequestException('Des vêtements sont déjà en production : la commande ne peut plus être annulée');
    }
    if (Number(c.montantPaye) > 0) {
      throw new BadRequestException('Un paiement est enregistré : remboursez-le en caisse avant d’annuler la commande');
    }
    const maintenant = new Date();
    await this.prisma.$transaction([
      this.prisma.commande.update({
        where: { id },
        data: { statut: STATUT_COMMANDE.CANCELLED, annuleeLe: maintenant, motifAnnulation: dto.motif.trim() },
      }),
      this.prisma.vetement.updateMany({ where: { commandeId: id, pressingId }, data: { statut: STATUT_VETEMENT.CANCELLED, statutDepuis: maintenant } }),
      this.prisma.evenementProduction.createMany({
        data: c.vetements.map((v) => ({
          pressingId, vetementId: v.id, utilisateurId: u.id, agenceId: c.agenceId,
          ancienStatut: v.statut, nouveauStatut: STATUT_VETEMENT.CANCELLED, source: 'MANUEL', commentaire: `Annulation : ${dto.motif.trim()}`,
        })),
      }),
      // Les QR Codes ne permettent plus de retrouver la commande pour la traiter
      this.prisma.qrCode.updateMany({
        where: { pressingId, OR: [{ commandeId: id }, { vetementId: { in: c.vetements.map((v) => v.id) } }] },
        data: { actif: false },
      }),
    ]);
    await this.audit.enregistrer({
      pressingId, utilisateurId: u.id, action: 'ANNULATION', entite: 'Commande', entiteId: id, details: { numero: c.numero, motif: dto.motif },
    });
    return this.detail(u, id);
  }
}
