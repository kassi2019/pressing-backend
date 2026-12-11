/**
 * =============================================================================
 * RAPPORTS (cahier §5.9, écran E13)
 * =============================================================================
 *   GET /rapports?du=AAAA-MM-JJ&au=AAAA-MM-JJ&agenceId=&utilisateurId=
 *
 * Deux périmètres selon les droits (matrice §3.1) :
 *   - « rapports.financiers » (gérant, responsable) : rapport COMPLET —
 *     commandes par statut et délais, chiffre d'affaires par jour, agence,
 *     prestation et utilisateur, encaissements, remboursements, soldes
 *     clients, crédits accordés, clôtures de caisse, réclamations ;
 *   - « rapports.caisse » seul (caissier) : rapport de CAISSE limité —
 *     encaissements, remboursements et clôtures ; uniquement ses propres
 *     opérations, sauf s'il supervise les caisses (« caisse.superviser »).
 *
 * Concordance (§14.1) : les encaissements sont calculés à partir des seuls
 * paiements CONFIRMÉS, comme la caisse et les clôtures.
 * Dates : une journée = 00:00 → 23:59 UTC, soit l'heure d'Abidjan (RG-015).
 * L'export Excel (CSV) et PDF (impression) est fait par le navigateur.
 * =============================================================================
 */
import { BadRequestException, Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSIONS } from '../common/permissions';
import { STATUT_COMMANDE, STATUT_VETEMENT, STATUTS_RECLAMATION_ACTIFS, TYPE_PAIEMENT } from '../common/constantes';
import { arrondir } from '../common/caisse';
import { UneDesPermissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte, verifierAccesAgence } from '../auth/utilisateur-connecte';

/** Période maximale d'un rapport (jours). */
const JOURS_MAX = 366;
const personne = { select: { id: true, matricule: true, nom: true, prenoms: true } } as const;

export class FiltresRapportDto {
  @IsDateString({}, { message: 'Date de début invalide' }) du!: string;
  @IsDateString({}, { message: 'Date de fin invalide' }) au!: string;
  @IsOptional() @Type(() => Number) @IsInt() agenceId?: number;
  @IsOptional() @Type(() => Number) @IsInt() utilisateurId?: number;
}

type Personne = { id: number; matricule: string; nom: string; prenoms: string | null };
const nomComplet = (p: Personne) => [p.prenoms, p.nom].filter(Boolean).join(' ');
const jour = (d: Date) => d.toISOString().slice(0, 10);

/** Additionne une valeur dans un tableau indexé par clé. */
function cumuler<T extends object>(table: Map<string, T>, cle: string, init: () => T, maj: (ligne: T) => void) {
  let ligne = table.get(cle);
  if (!ligne) table.set(cle, (ligne = init()));
  maj(ligne);
}

@Injectable()
export class RapportsService {
  constructor(private prisma: PrismaService) {}

  async rapport(u: UtilisateurConnecte, f: FiltresRapportDto) {
    const pressingId = exigerPressing(u);
    const peut = (code: string) => u.permissions.includes(code);
    const complet = peut(PERMISSIONS.RAPPORTS_FINANCIERS.code);
    const toutesCaisses = complet || peut(PERMISSIONS.CAISSE_SUPERVISER.code);

    // --- Période ---
    const debut = new Date(`${f.du.slice(0, 10)}T00:00:00.000Z`);
    const fin = new Date(`${f.au.slice(0, 10)}T23:59:59.999Z`);
    if (fin < debut) throw new BadRequestException('La date de fin précède la date de début');
    const nbJours = Math.round((fin.getTime() - debut.getTime()) / 86_400_000);
    if (nbJours > JOURS_MAX) throw new BadRequestException(`Période trop longue : ${JOURS_MAX} jours au maximum`);

    // --- Périmètre : agences autorisées, et ses seules opérations pour un caissier ---
    if (f.agenceId) verifierAccesAgence(u, f.agenceId);
    const agences = f.agenceId ? [f.agenceId] : u.agenceIds;
    const utilisateurId = toutesCaisses ? f.utilisateurId : u.id;

    const [encaissements, caisse, utilisateurs] = await Promise.all([
      this.encaissements(pressingId, agences, debut, fin, utilisateurId, complet),
      this.caisse(pressingId, agences, debut, fin, utilisateurId),
      toutesCaisses
        ? this.prisma.utilisateur.findMany({ where: { pressingId }, orderBy: [{ actif: 'desc' }, { nom: 'asc' }], select: { ...personne.select, actif: true } })
        : Promise.resolve([]),
    ]);

    const base = {
      perimetre: complet ? 'COMPLET' : 'CAISSE',
      periode: { du: jour(debut), au: jour(fin), jours: nbJours + 1 },
      filtres: { agenceId: f.agenceId ?? null, utilisateurId: utilisateurId ?? null, utilisateurImpose: !toutesCaisses },
      utilisateurs,
      encaissements,
      caisse,
      genereLe: new Date(),
    };
    if (!complet) return base;

    const [activite, soldes, reclamations] = await Promise.all([
      this.activite(pressingId, agences, debut, fin, utilisateurId),
      this.soldes(pressingId, agences, debut, fin, utilisateurId),
      this.reclamations(pressingId, agences, debut, fin),
    ]);
    return { ...base, ...activite, soldes, reclamations };
  }

  // ---------------------------------------------------------------------------
  // Commandes, chiffre d'affaires, délais
  // ---------------------------------------------------------------------------
  private async activite(pressingId: number, agences: number[], debut: Date, fin: Date, utilisateurId?: number) {
    const commandes = await this.prisma.commande.findMany({
      where: { pressingId, agenceId: { in: agences }, deposeLe: { gte: debut, lte: fin }, creeParId: utilisateurId },
      select: {
        id: true, statut: true, priorite: true, deposeLe: true, retraitPrevuLe: true,
        montantTotal: true, montantRemise: true, montantSupplements: true, montantPaye: true, solde: true,
        agence: { select: { id: true, nom: true } },
        creePar: personne,
        vetements: {
          select: { id: true, statut: true, montantLigne: true, prestation: { select: { nom: true } } },
        },
      },
    });
    const valides = commandes.filter((c) => c.statut !== STATUT_COMMANDE.CANCELLED);

    // --- Statuts ---
    const parStatut: Record<string, number> = {};
    for (const c of commandes) parStatut[c.statut] = (parStatut[c.statut] ?? 0) + 1;

    // --- Délais : date à laquelle la commande est devenue prête ---
    // = dernier vêtement passé « Prêt » pour la première fois (vêtements annulés exclus)
    const idsVetements = valides.flatMap((c) => c.vetements.filter((v) => v.statut !== STATUT_VETEMENT.CANCELLED).map((v) => v.id));
    const premiersPrets = new Map<number, Date>();
    for (let i = 0; i < idsVetements.length; i += 2000) {
      const lot = await this.prisma.evenementProduction.groupBy({
        by: ['vetementId'],
        where: { pressingId, vetementId: { in: idsVetements.slice(i, i + 2000) }, nouveauStatut: STATUT_VETEMENT.READY },
        _min: { survenuLe: true },
      });
      for (const l of lot) if (l._min.survenuLe) premiersPrets.set(l.vetementId, l._min.survenuLe);
    }
    const maintenant = new Date();
    let nbTerminees = 0;
    let totalHeures = 0;
    let nbEcheances = 0;
    let nbRetards = 0;
    let enRetardActuellement = 0;
    for (const c of valides) {
      const vets = c.vetements.filter((v) => v.statut !== STATUT_VETEMENT.CANCELLED);
      const dates = vets.map((v) => premiersPrets.get(v.id));
      const pretLe = vets.length && dates.every(Boolean) ? new Date(Math.max(...dates.map((d) => d!.getTime()))) : null;
      if (pretLe) {
        nbTerminees += 1;
        totalHeures += (pretLe.getTime() - c.deposeLe.getTime()) / 3_600_000;
      }
      // Taux de retard : commandes prêtes, ou dont la date prévue est passée
      if (c.retraitPrevuLe && (pretLe || c.retraitPrevuLe < maintenant)) {
        nbEcheances += 1;
        if (pretLe ? pretLe > c.retraitPrevuLe : true) nbRetards += 1;
      }
      if (!pretLe && c.retraitPrevuLe && c.retraitPrevuLe < maintenant
        && [STATUT_COMMANDE.RECEIVED, STATUT_COMMANDE.IN_PROGRESS].includes(c.statut as never)) enRetardActuellement += 1;
    }

    // --- Chiffre d'affaires (commandes déposées, hors annulées) ---
    const parJour = new Map<string, { date: string; nombre: number; montant: number }>();
    for (let d = new Date(debut); d <= fin; d.setUTCDate(d.getUTCDate() + 1)) {
      parJour.set(jour(d), { date: jour(d), nombre: 0, montant: 0 });
    }
    const parAgence = new Map<string, { agence: string; nombre: number; montant: number }>();
    const parUtilisateur = new Map<string, { utilisateur: string; matricule: string; nombre: number; montant: number }>();
    const parPrestation = new Map<string, { prestation: string; vetements: number; montant: number }>();
    let chiffreAffaires = 0;
    let remises = 0;
    let supplements = 0;
    let nbVetements = 0;
    for (const c of valides) {
      const total = Number(c.montantTotal);
      chiffreAffaires += total;
      remises += Number(c.montantRemise);
      supplements += Number(c.montantSupplements);
      cumuler(parJour, jour(c.deposeLe), () => ({ date: jour(c.deposeLe), nombre: 0, montant: 0 }), (l) => { l.nombre += 1; l.montant += total; });
      cumuler(parAgence, String(c.agence.id), () => ({ agence: c.agence.nom, nombre: 0, montant: 0 }), (l) => { l.nombre += 1; l.montant += total; });
      cumuler(parUtilisateur, String(c.creePar.id), () => ({ utilisateur: nomComplet(c.creePar), matricule: c.creePar.matricule, nombre: 0, montant: 0 }),
        (l) => { l.nombre += 1; l.montant += total; });
      for (const v of c.vetements) {
        if (v.statut === STATUT_VETEMENT.CANCELLED) continue;
        nbVetements += 1;
        const nom = v.prestation?.nom ?? 'Hors catalogue';
        cumuler(parPrestation, nom, () => ({ prestation: nom, vetements: 0, montant: 0 }), (l) => { l.vetements += 1; l.montant += Number(v.montantLigne); });
      }
    }
    const trierParMontant = <T extends { montant: number }>(m: Map<string, T>) =>
      [...m.values()].map((l) => ({ ...l, montant: arrondir(l.montant) })).sort((a, b) => b.montant - a.montant);

    return {
      commandes: {
        recues: commandes.length,
        annulees: parStatut[STATUT_COMMANDE.CANCELLED] ?? 0,
        express: valides.filter((c) => c.priorite === 'EXPRESS').length,
        parStatut,
        enRetardActuellement,
        terminees: nbTerminees,
        tempsMoyenHeures: nbTerminees ? Math.round((totalHeures / nbTerminees) * 10) / 10 : null,
        echeances: nbEcheances,
        retards: nbRetards,
        tauxRetard: nbEcheances ? Math.round((nbRetards / nbEcheances) * 1000) / 10 : null,
      },
      ventes: {
        chiffreAffaires: arrondir(chiffreAffaires),
        nbCommandes: valides.length,
        nbVetements,
        panierMoyen: valides.length ? arrondir(chiffreAffaires / valides.length) : 0,
        remises: arrondir(remises),
        supplements: arrondir(supplements),
        // Montants facturés sur les commandes de la période, encore dus à ce jour
        resteADu: arrondir(valides.reduce((s, c) => s + Math.max(0, Number(c.solde)), 0)),
        parJour: [...parJour.values()].map((l) => ({ ...l, montant: arrondir(l.montant) })),
        parAgence: trierParMontant(parAgence),
        parPrestation: trierParMontant(parPrestation),
        parUtilisateur: trierParMontant(parUtilisateur),
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Encaissements et remboursements (paiements confirmés de la période)
  // ---------------------------------------------------------------------------
  private async encaissements(pressingId: number, agences: number[], debut: Date, fin: Date, utilisateurId: number | undefined, complet: boolean) {
    const paiements = await this.prisma.paiement.findMany({
      where: {
        pressingId, statut: 'CONFIRME', payeLe: { gte: debut, lte: fin }, recuParId: utilisateurId,
        commande: { agenceId: { in: agences } },
      },
      orderBy: { payeLe: 'asc' },
      select: {
        id: true, type: true, moyen: true, montant: true, payeLe: true, motif: true,
        recuPar: personne,
        commande: { select: { id: true, numero: true, client: { select: { nomComplet: true } } } },
        _count: { select: { retraits: true } },
      },
    });

    const parMoyen = new Map<string, { moyen: string; nombre: number; encaisse: number; rembourse: number }>();
    const parJour = new Map<string, { date: string; encaisse: number; rembourse: number }>();
    const parUtilisateur = new Map<string, { utilisateur: string; matricule: string; nombre: number; encaisse: number; rembourse: number }>();
    let encaisse = 0;
    let rembourse = 0;
    let auRetrait = 0;
    for (const p of paiements) {
      const m = Number(p.montant);
      const estRemb = p.type === TYPE_PAIEMENT.REMBOURSEMENT;
      if (estRemb) rembourse += m;
      else {
        encaisse += m;
        if (p._count.retraits > 0) auRetrait += m;
      }
      const ajouter = (l: { encaisse: number; rembourse: number }) => (estRemb ? (l.rembourse += m) : (l.encaisse += m));
      cumuler(parMoyen, p.moyen, () => ({ moyen: p.moyen, nombre: 0, encaisse: 0, rembourse: 0 }), (l) => { l.nombre += 1; ajouter(l); });
      cumuler(parJour, jour(p.payeLe), () => ({ date: jour(p.payeLe), encaisse: 0, rembourse: 0 }), ajouter);
      cumuler(parUtilisateur, String(p.recuPar.id),
        () => ({ utilisateur: nomComplet(p.recuPar), matricule: p.recuPar.matricule, nombre: 0, encaisse: 0, rembourse: 0 }),
        (l) => { l.nombre += 1; ajouter(l); });
    }
    const net = <T extends { encaisse: number; rembourse: number }>(l: T) =>
      ({ ...l, encaisse: arrondir(l.encaisse), rembourse: arrondir(l.rembourse), net: arrondir(l.encaisse - l.rembourse) });

    return {
      nombre: paiements.length,
      encaisse: arrondir(encaisse),
      rembourse: arrondir(rembourse),
      net: arrondir(encaisse - rembourse),
      // Avances et acomptes : paiements faits en dehors d'un retrait
      avances: arrondir(encaisse - auRetrait),
      reglesAuRetrait: arrondir(auRetrait),
      parMoyen: [...parMoyen.values()].map(net).sort((a, b) => b.net - a.net),
      parJour: [...parJour.values()].map(net),
      parUtilisateur: complet || parUtilisateur.size > 1 ? [...parUtilisateur.values()].map(net).sort((a, b) => b.net - a.net) : [],
      remboursements: paiements
        .filter((p) => p.type === TYPE_PAIEMENT.REMBOURSEMENT)
        .reverse()
        .slice(0, 100)
        .map((p) => ({
          id: p.id, payeLe: p.payeLe, montant: Number(p.montant), moyen: p.moyen, motif: p.motif,
          commande: { id: p.commande.id, numero: p.commande.numero, client: p.commande.client.nomComplet },
          par: nomComplet(p.recuPar),
        })),
    };
  }

  // ---------------------------------------------------------------------------
  // Clôtures de caisse de la période
  // ---------------------------------------------------------------------------
  private async caisse(pressingId: number, agences: number[], debut: Date, fin: Date, utilisateurId?: number) {
    const sessions = await this.prisma.sessionCaisse.findMany({
      where: { pressingId, agenceId: { in: agences }, statut: 'CLOTUREE', clotureeLe: { gte: debut, lte: fin }, utilisateurId },
      orderBy: { clotureeLe: 'asc' },
      select: {
        id: true, ouverteLe: true, clotureeLe: true, fondDeCaisse: true, montantAttendu: true, montantCompte: true, observations: true,
        utilisateur: personne,
        agence: { select: { nom: true } },
      },
    });
    const lignes = sessions.map((s) => ({
      id: s.id,
      ouverteLe: s.ouverteLe,
      clotureeLe: s.clotureeLe,
      caissier: nomComplet(s.utilisateur),
      matricule: s.utilisateur.matricule,
      agence: s.agence.nom,
      attendu: Number(s.montantAttendu ?? 0),
      compte: Number(s.montantCompte ?? 0),
      ecart: arrondir(Number(s.montantCompte ?? 0) - Number(s.montantAttendu ?? 0)),
      observations: s.observations,
    }));
    const ouvertes = await this.prisma.sessionCaisse.count({ where: { pressingId, agenceId: { in: agences }, statut: 'OUVERTE', utilisateurId } });
    return {
      clotures: lignes.length,
      avecEcart: lignes.filter((l) => l.ecart !== 0).length,
      manquants: arrondir(lignes.filter((l) => l.ecart < 0).reduce((s, l) => s + l.ecart, 0)),
      excedents: arrondir(lignes.filter((l) => l.ecart > 0).reduce((s, l) => s + l.ecart, 0)),
      caissesOuvertes: ouvertes,
      sessions: lignes,
    };
  }

  // ---------------------------------------------------------------------------
  // Soldes clients (à ce jour) et crédits accordés au retrait (période)
  // ---------------------------------------------------------------------------
  private async soldes(pressingId: number, agences: number[], debut: Date, fin: Date, utilisateurId?: number) {
    const ouvertes = { pressingId, agenceId: { in: agences }, statut: { not: STATUT_COMMANDE.CANCELLED }, solde: { gt: 0 } };
    const [total, plusGros, credits] = await Promise.all([
      this.prisma.commande.aggregate({ where: ouvertes, _sum: { solde: true }, _count: true }),
      this.prisma.commande.findMany({
        where: ouvertes,
        orderBy: { solde: 'desc' },
        take: 20,
        select: { id: true, numero: true, statut: true, deposeLe: true, solde: true, client: { select: { id: true, nomComplet: true, telephone: true } } },
      }),
      this.prisma.retrait.findMany({
        where: { pressingId, agenceId: { in: agences }, remisLe: { gte: debut, lte: fin }, soldeRestant: { gt: 0 }, remisParId: utilisateurId },
        orderBy: { remisLe: 'desc' },
        select: {
          id: true, remisLe: true, soldeRestant: true, motifCredit: true,
          remisPar: personne,
          commande: { select: { id: true, numero: true, solde: true, client: { select: { nomComplet: true } } } },
        },
      }),
    ]);
    return {
      // Photo à la date du jour, toutes périodes confondues
      totalDu: arrondir(Number(total._sum.solde ?? 0)),
      nbCommandes: total._count,
      plusGros: plusGros.map((c) => ({ ...c, solde: Number(c.solde) })),
      credits: {
        nombre: credits.length,
        montant: arrondir(credits.reduce((s, r) => s + Number(r.soldeRestant), 0)),
        liste: credits.slice(0, 50).map((r) => ({
          id: r.id, remisLe: r.remisLe, montant: Number(r.soldeRestant), motif: r.motifCredit, par: nomComplet(r.remisPar),
          commande: { id: r.commande.id, numero: r.commande.numero, client: r.commande.client.nomComplet, soldeActuel: Number(r.commande.solde) },
        })),
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Réclamations de la période
  // ---------------------------------------------------------------------------
  private async reclamations(pressingId: number, agences: number[], debut: Date, fin: Date) {
    const where = { pressingId, commande: { agenceId: { in: agences } }, creeLe: { gte: debut, lte: fin } };
    const [parType, parStatut, actives] = await Promise.all([
      this.prisma.reclamation.groupBy({ by: ['type'], where, _count: true }),
      this.prisma.reclamation.groupBy({ by: ['statut'], where, _count: true }),
      this.prisma.reclamation.count({ where: { pressingId, commande: { agenceId: { in: agences } }, statut: { in: STATUTS_RECLAMATION_ACTIFS } } }),
    ]);
    return {
      total: parType.reduce((s, l) => s + l._count, 0),
      parType: Object.fromEntries(parType.map((l) => [l.type, l._count])),
      parStatut: Object.fromEntries(parStatut.map((l) => [l.statut, l._count])),
      activesAujourdhui: actives,
    };
  }
}

@Controller('rapports')
export class RapportsController {
  constructor(private service: RapportsService) {}

  @Get()
  @UneDesPermissions(PERMISSIONS.RAPPORTS_FINANCIERS.code, PERMISSIONS.RAPPORTS_CAISSE.code)
  rapport(@Query() f: FiltresRapportDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.rapport(u, f);
  }
}

@Module({ controllers: [RapportsController], providers: [RapportsService] })
export class RapportsModule {}
