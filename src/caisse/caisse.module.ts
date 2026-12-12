/**
 * =============================================================================
 * CAISSE ET PAIEMENTS (cahier §5.7, écran E08, tests T08, T09, T14)
 * =============================================================================
 *   POST  /commandes/:id/paiements          encaisser (avance, solde, complément)
 *   POST  /commandes/:id/remboursements     rembourser (motif obligatoire)
 *   GET   /caisse/mes-sessions              mes caisses ouvertes, avec leurs totaux
 *   POST  /caisse/sessions                  ouvrir ma caisse avec un fond de caisse
 *   PATCH /caisse/sessions/:id              corriger le fond (avant toute opération)
 *   GET   /caisse/sessions                  liste des sessions (les miennes, ou toute
 *                                           l'équipe avec « caisse.superviser »)
 *   GET   /caisse/sessions/:id              rapport d'une session
 *   POST  /caisse/sessions/:id/cloture      clôturer : espèces comptées, écart
 *   POST  /caisse/sessions/:id/impressions  ticket de clôture (80 mm)
 *   GET   /caisse/operations                historique des opérations de caisse
 *
 * Paiements et remboursements acceptent l'en-tête Idempotency-Key : un double
 * clic n'encaisse jamais deux fois. Un pressing suspendu peut encore encaisser
 * et clôturer (on ne bloque pas l'argent dû ni le contrôle de la caisse).
 * =============================================================================
 */
import {
  BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, Headers, Injectable, Module, NotFoundException, Param,
  ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { STATUT_COMMANDE, TYPE_PAIEMENT } from '../common/constantes';
import { arrondir, enregistrerMouvement, formatMontant, totauxSession } from '../common/caisse';
import { executerUneFois } from '../common/idempotence';
import { avecMessage } from '../common/reponse';
import { AutoriseSiSuspendu, Permissions, UneDesPermissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte, verifierAccesAgence } from '../auth/utilisateur-connecte';
import { CommandesModule } from '../commandes/commandes.module';
import { CommandesService } from '../commandes/commandes.service';
import { ImpressionsService } from '../commandes/commandes.module';
import {
  CloturerSessionDto, EncaisserDto, ModifierFondDto, OuvrirSessionDto, RechercheOperationsDto, RechercheSessionsDto, RembourserDto,
} from './caisse.dto';

const TAILLE_PAGE = 50;
const personne = { select: { id: true, matricule: true, nom: true, prenoms: true } };

/** Période « du … au … » (dates du jour, bornes incluses). */
function periode(du?: string, au?: string) {
  if (!du && !au) return undefined;
  const fin = au ? new Date(au) : undefined;
  if (fin) fin.setUTCHours(23, 59, 59, 999);
  return { gte: du ? new Date(du) : undefined, lte: fin };
}

@Injectable()
export class CaisseService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private commandes: CommandesService,
    private impressions: ImpressionsService,
  ) {}

  private superviseur = (u: UtilisateurConnecte) => u.permissions.includes(PERMISSIONS.CAISSE_SUPERVISER.code);

  private async commandeAccessible(u: UtilisateurConnecte, commandeId: number) {
    const pressingId = exigerPressing(u);
    const c = await this.prisma.commande.findFirst({ where: { id: commandeId, pressingId }, select: { id: true, agenceId: true, numero: true, statut: true } });
    if (!c) throw new NotFoundException('Commande introuvable');
    verifierAccesAgence(u, c.agenceId);
    return c;
  }

  // ===========================================================================
  // PAIEMENTS ET REMBOURSEMENTS
  // ===========================================================================
  async encaisser(u: UtilisateurConnecte, commandeId: number, dto: EncaisserDto, cle?: string) {
    const pressingId = exigerPressing(u);
    const c = await this.commandeAccessible(u, commandeId);
    const { id, deja } = await executerUneFois(this.prisma, pressingId, cle, `POST /commandes/${commandeId}/paiements`, async (tx) => {
      const p = await enregistrerMouvement(tx, {
        pressingId, commandeId, utilisateurId: u.id, type: TYPE_PAIEMENT.PAIEMENT,
        montant: dto.montant, moyen: dto.moyen, reference: dto.reference, montantRecu: dto.montantRecu,
      });
      return p.id;
    });
    if (!deja) {
      await this.audit.enregistrer({
        pressingId, utilisateurId: u.id, action: 'PAIEMENT', entite: 'Commande', entiteId: commandeId,
        details: { numero: c.numero, paiementId: id, montant: dto.montant, moyen: dto.moyen },
      });
    }
    return { paiementId: id, deja, commande: await this.commandes.detail(u, commandeId) };
  }

  async rembourser(u: UtilisateurConnecte, commandeId: number, dto: RembourserDto, cle?: string) {
    const pressingId = exigerPressing(u);
    const c = await this.commandeAccessible(u, commandeId);
    if (c.statut === STATUT_COMMANDE.DELIVERED) {
      throw new BadRequestException('Commande déjà remise au client : un dédommagement passera par une réclamation.');
    }
    const motif = dto.motif.trim();
    if (!motif) throw new BadRequestException('Le motif du remboursement est obligatoire');
    const { id, deja } = await executerUneFois(this.prisma, pressingId, cle, `POST /commandes/${commandeId}/remboursements`, async (tx) => {
      const p = await enregistrerMouvement(tx, {
        pressingId, commandeId, utilisateurId: u.id, type: TYPE_PAIEMENT.REMBOURSEMENT,
        montant: dto.montant, moyen: dto.moyen, reference: dto.reference, motif,
      });
      return p.id;
    });
    if (!deja) {
      await this.audit.enregistrer({
        pressingId, utilisateurId: u.id, action: 'REMBOURSEMENT', entite: 'Commande', entiteId: commandeId,
        details: { numero: c.numero, paiementId: id, montant: dto.montant, moyen: dto.moyen, motif },
      });
    }
    return { paiementId: id, deja, commande: await this.commandes.detail(u, commandeId) };
  }

  // ===========================================================================
  // SESSIONS DE CAISSE
  // ===========================================================================
  /** Mes caisses ouvertes (une par agence au plus), avec leurs totaux. */
  async mesSessions(u: UtilisateurConnecte) {
    const pressingId = exigerPressing(u);
    const sessions = await this.prisma.sessionCaisse.findMany({
      where: { pressingId, utilisateurId: u.id, statut: 'OUVERTE' },
      orderBy: { ouverteLe: 'asc' },
      include: {
        agence: { select: { id: true, code: true, nom: true } },
        paiements: { select: { type: true, moyen: true, montant: true, statut: true } },
      },
    });
    return sessions.map(({ paiements, ...s }) => ({
      ...s,
      nbOperations: paiements.length,
      totaux: totauxSession(Number(s.fondDeCaisse), paiements),
    }));
  }

  async ouvrir(u: UtilisateurConnecte, dto: OuvrirSessionDto) {
    const pressingId = exigerPressing(u);
    verifierAccesAgence(u, dto.agenceId);
    const agence = await this.prisma.agence.findFirst({ where: { id: dto.agenceId, pressingId, actif: true }, select: { id: true, nom: true } });
    if (!agence) throw new BadRequestException('Agence inconnue ou désactivée');
    const existante = await this.prisma.sessionCaisse.findFirst({
      where: { pressingId, agenceId: dto.agenceId, utilisateurId: u.id, statut: 'OUVERTE' },
      select: { id: true },
    });
    if (existante) {
      throw new ConflictException({ message: `Votre caisse est déjà ouverte à ${agence.nom}`, donnees: { sessionId: existante.id } });
    }
    let session;
    try {
      session = await this.prisma.sessionCaisse.create({
        data: { pressingId, agenceId: dto.agenceId, utilisateurId: u.id, fondDeCaisse: arrondir(dto.fondDeCaisse), statut: 'OUVERTE' },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('Votre caisse vient d’être ouverte');
      throw e;
    }
    await this.audit.enregistrer({
      pressingId, utilisateurId: u.id, action: 'OUVERTURE_CAISSE', entite: 'SessionCaisse', entiteId: session.id,
      details: { agence: agence.nom, fondDeCaisse: dto.fondDeCaisse },
    });
    return session;
  }

  /** Corriger le fond de caisse : seulement avant toute opération (sinon l'écart se justifie à la clôture). */
  async modifierFond(u: UtilisateurConnecte, id: number, dto: ModifierFondDto) {
    const pressingId = exigerPressing(u);
    const s = await this.prisma.sessionCaisse.findFirst({ where: { id, pressingId }, include: { _count: { select: { paiements: true } } } });
    if (!s) throw new NotFoundException('Session de caisse introuvable');
    if (s.utilisateurId !== u.id) throw new ForbiddenException('Seul le titulaire de la caisse peut modifier son fond');
    if (s.statut !== 'OUVERTE') throw new BadRequestException('Cette caisse est clôturée');
    if (s._count.paiements > 0) {
      throw new BadRequestException('Des opérations sont déjà enregistrées : le fond ne peut plus changer. Expliquez l’écart à la clôture.');
    }
    const maj = await this.prisma.sessionCaisse.update({ where: { id }, data: { fondDeCaisse: arrondir(dto.fondDeCaisse) } });
    await this.audit.enregistrer({
      pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'SessionCaisse', entiteId: id,
      details: { fondDeCaisse: { avant: Number(s.fondDeCaisse), apres: dto.fondDeCaisse } },
    });
    return maj;
  }

  /** Session visible : la sienne, ou celles des agences accessibles pour un superviseur. */
  private async sessionAccessible(u: UtilisateurConnecte, id: number) {
    const pressingId = exigerPressing(u);
    const s = await this.prisma.sessionCaisse.findFirst({ where: { id, pressingId } });
    if (!s) throw new NotFoundException('Session de caisse introuvable');
    if (s.utilisateurId !== u.id) {
      if (!this.superviseur(u)) throw new ForbiddenException("Cette caisse n'est pas la vôtre");
      verifierAccesAgence(u, s.agenceId);
    }
    return s;
  }

  /** Rapport complet d'une session (écran de clôture, ticket de clôture). */
  async rapport(u: UtilisateurConnecte, id: number) {
    await this.sessionAccessible(u, id);
    const s = await this.prisma.sessionCaisse.findUniqueOrThrow({
      where: { id },
      include: {
        utilisateur: personne,
        agence: { select: { id: true, code: true, nom: true, adresse: true, telephone: true } },
        pressing: { select: { nom: true, telephone: true, enteteTicket: true, logoUrl: true, devise: true } },
        paiements: {
          orderBy: { payeLe: 'asc' },
          include: { commande: { select: { id: true, numero: true, client: { select: { nomComplet: true } } } } },
        },
      },
    });
    const totaux = totauxSession(Number(s.fondDeCaisse), s.paiements);
    const attendu = s.statut === 'CLOTUREE' ? Number(s.montantAttendu) : totaux.especesAttendues;
    return {
      ...s,
      totaux,
      montantAttendu: attendu,
      ecart: s.statut === 'CLOTUREE' ? arrondir(Number(s.montantCompte) - attendu) : null,
      modifiable: s.statut === 'OUVERTE' && (s.utilisateurId === u.id || this.superviseur(u)),
    };
  }

  /** Clôture (T14) : espèces comptées, écart affiché ; un écart doit être expliqué. */
  async cloturer(u: UtilisateurConnecte, id: number, dto: CloturerSessionDto) {
    const pressingId = exigerPressing(u);
    const s = await this.sessionAccessible(u, id);
    if (s.utilisateurId === u.id && !u.permissions.includes(PERMISSIONS.CAISSE_CLOTURER.code) && !this.superviseur(u)) {
      throw new ForbiddenException("Vous n'avez pas le droit de clôturer une caisse");
    }
    if (s.statut !== 'OUVERTE') throw new BadRequestException('Cette caisse est déjà clôturée');

    const mouvements = await this.prisma.paiement.findMany({ where: { sessionCaisseId: id }, select: { type: true, moyen: true, montant: true, statut: true } });
    const totaux = totauxSession(Number(s.fondDeCaisse), mouvements);
    const compte = arrondir(dto.montantCompte);
    const ecart = arrondir(compte - totaux.especesAttendues);
    const observations = dto.observations?.trim() || null;
    if (ecart !== 0 && !observations) {
      throw new BadRequestException({
        message: `Écart de ${ecart > 0 ? '+' : '−'}${formatMontant(Math.abs(ecart))} entre les espèces comptées et attendues : expliquez-le dans les observations.`,
        donnees: { ecart, especesAttendues: totaux.especesAttendues },
      });
    }

    // Clôture conditionnée au statut : deux clôtures simultanées ne passent pas toutes les deux
    const maj = await this.prisma.sessionCaisse.updateMany({
      where: { id, statut: 'OUVERTE' },
      data: { statut: 'CLOTUREE', clotureeLe: new Date(), montantAttendu: totaux.especesAttendues, montantCompte: compte, observations },
    });
    if (maj.count === 0) throw new ConflictException('Cette caisse vient d’être clôturée');
    await this.audit.enregistrer({
      pressingId, utilisateurId: u.id, action: 'CLOTURE_CAISSE', entite: 'SessionCaisse', entiteId: id,
      details: {
        titulaire: s.utilisateurId, attendu: totaux.especesAttendues, compte, ecart, observations,
        parQuelquUnDAutre: s.utilisateurId !== u.id || undefined,
      },
    });
    return this.rapport(u, id);
  }

  async lister(u: UtilisateurConnecte, f: RechercheSessionsDto) {
    const pressingId = exigerPressing(u);
    if (f.agenceId) verifierAccesAgence(u, f.agenceId);
    const where: Prisma.SessionCaisseWhereInput = {
      pressingId,
      agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds },
      statut: f.statut,
      ouverteLe: periode(f.du, f.au),
    };
    if (!this.superviseur(u)) where.utilisateurId = u.id;
    else if (f.utilisateurId) where.utilisateurId = f.utilisateurId;

    const page = f.page ?? 1;
    const [total, sessions] = await Promise.all([
      this.prisma.sessionCaisse.count({ where }),
      this.prisma.sessionCaisse.findMany({
        where,
        orderBy: [{ statut: 'desc' }, { ouverteLe: 'desc' }], // OUVERTE avant CLOTUREE
        skip: (page - 1) * TAILLE_PAGE,
        take: TAILLE_PAGE,
        include: { utilisateur: personne, agence: { select: { id: true, nom: true } } },
      }),
    ]);
    const mouvements = sessions.length
      ? await this.prisma.paiement.findMany({
          where: { sessionCaisseId: { in: sessions.map((s) => s.id) } },
          select: { sessionCaisseId: true, type: true, moyen: true, montant: true, statut: true },
        })
      : [];
    const elements = sessions.map((s) => {
      const totaux = totauxSession(Number(s.fondDeCaisse), mouvements.filter((m) => m.sessionCaisseId === s.id));
      const attendu = s.statut === 'CLOTUREE' ? Number(s.montantAttendu) : totaux.especesAttendues;
      return {
        ...s,
        totalNet: totaux.totalNet,
        nbOperations: mouvements.filter((m) => m.sessionCaisseId === s.id).length,
        montantAttendu: attendu,
        ecart: s.statut === 'CLOTUREE' ? arrondir(Number(s.montantCompte) - attendu) : null,
      };
    });
    return { elements, total, page, taille: TAILLE_PAGE };
  }

  /** Historique des opérations : les miennes, ou celles de l'équipe pour un superviseur. */
  async operations(u: UtilisateurConnecte, f: RechercheOperationsDto) {
    const pressingId = exigerPressing(u);
    if (f.agenceId) verifierAccesAgence(u, f.agenceId);
    const where: Prisma.PaiementWhereInput = {
      pressingId,
      commande: { agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds } },
      sessionCaisseId: f.sessionId,
      moyen: f.moyen,
      type: f.type,
      payeLe: periode(f.du, f.au),
    };
    if (!this.superviseur(u)) where.recuParId = u.id;
    const page = f.page ?? 1;
    const [total, elements, sommes] = await Promise.all([
      this.prisma.paiement.count({ where }),
      this.prisma.paiement.findMany({
        where,
        orderBy: { payeLe: 'desc' },
        skip: (page - 1) * TAILLE_PAGE,
        take: TAILLE_PAGE,
        include: {
          recuPar: personne,
          commande: { select: { id: true, numero: true, client: { select: { nomComplet: true } }, agence: { select: { nom: true } } } },
        },
      }),
      this.prisma.paiement.groupBy({ by: ['type'], where: { ...where, statut: 'CONFIRME' }, _sum: { montant: true } }),
    ]);
    const somme = (type: string) => Number(sommes.find((s) => s.type === type)?._sum.montant ?? 0);
    const encaisse = somme(TYPE_PAIEMENT.PAIEMENT);
    const rembourse = somme(TYPE_PAIEMENT.REMBOURSEMENT);
    return { elements, total, page, taille: TAILLE_PAGE, totaux: { encaisse, rembourse, net: arrondir(encaisse - rembourse) } };
  }

  /** Ticket de clôture : uniquement une caisse clôturée (le rapport est alors figé). */
  async imprimerCloture(u: UtilisateurConnecte, id: number) {
    const session = await this.rapport(u, id);
    if (session.statut !== 'CLOTUREE') throw new BadRequestException('Clôturez la caisse avant d’imprimer le ticket de clôture');
    const impression = await this.impressions.enregistrer(u, { commandeId: null, typeDocument: 'CLOTURE_CAISSE', referenceId: String(id) });
    return { impression, session };
  }
}

@Controller('commandes')
export class PaiementsController {
  constructor(private service: CaisseService) {}

  @Post(':id/paiements')
  @Permissions(PERMISSIONS.CAISSE_ENCAISSER.code)
  @AutoriseSiSuspendu()
  async encaisser(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EncaisserDto,
    @UtilisateurCourant() u: UtilisateurConnecte,
    @Headers('idempotency-key') cle?: string,
  ) {
    const r = await this.service.encaisser(u, id, dto, cle);
    return avecMessage(r, r.deja ? 'Paiement déjà enregistré' : `${formatMontant(dto.montant)} encaissés`);
  }

  @Post(':id/remboursements')
  @Permissions(PERMISSIONS.CAISSE_REMBOURSER.code)
  async rembourser(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RembourserDto,
    @UtilisateurCourant() u: UtilisateurConnecte,
    @Headers('idempotency-key') cle?: string,
  ) {
    const r = await this.service.rembourser(u, id, dto, cle);
    return avecMessage(r, r.deja ? 'Remboursement déjà enregistré' : `${formatMontant(dto.montant)} remboursés`);
  }
}

@Controller('caisse')
export class CaisseController {
  constructor(private service: CaisseService) {}

  @Get('mes-sessions')
  @UneDesPermissions(PERMISSIONS.CAISSE_ENCAISSER.code, PERMISSIONS.CAISSE_CLOTURER.code, PERMISSIONS.CAISSE_SUPERVISER.code)
  mesSessions(@UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.mesSessions(u);
  }

  @Post('sessions')
  @Permissions(PERMISSIONS.CAISSE_CLOTURER.code)
  async ouvrir(@Body() dto: OuvrirSessionDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.ouvrir(u, dto), `Caisse ouverte avec un fond de ${formatMontant(dto.fondDeCaisse)}`);
  }

  @Patch('sessions/:id')
  @Permissions(PERMISSIONS.CAISSE_CLOTURER.code)
  async modifierFond(@Param('id', ParseIntPipe) id: number, @Body() dto: ModifierFondDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.modifierFond(u, id, dto), 'Fond de caisse modifié');
  }

  @Get('sessions')
  @UneDesPermissions(PERMISSIONS.CAISSE_CLOTURER.code, PERMISSIONS.CAISSE_SUPERVISER.code, PERMISSIONS.RAPPORTS_CAISSE.code)
  lister(@Query() f: RechercheSessionsDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.lister(u, f);
  }

  @Get('sessions/:id')
  @UneDesPermissions(PERMISSIONS.CAISSE_ENCAISSER.code, PERMISSIONS.CAISSE_CLOTURER.code, PERMISSIONS.CAISSE_SUPERVISER.code, PERMISSIONS.RAPPORTS_CAISSE.code)
  rapport(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.rapport(u, id);
  }

  @Post('sessions/:id/cloture')
  @UneDesPermissions(PERMISSIONS.CAISSE_CLOTURER.code, PERMISSIONS.CAISSE_SUPERVISER.code)
  @AutoriseSiSuspendu()
  async cloturer(@Param('id', ParseIntPipe) id: number, @Body() dto: CloturerSessionDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    const r = await this.service.cloturer(u, id, dto);
    return avecMessage(r, r.ecart ? `Caisse clôturée avec un écart de ${formatMontant(r.ecart)}` : 'Caisse clôturée sans écart');
  }

  @Post('sessions/:id/impressions')
  @UneDesPermissions(PERMISSIONS.CAISSE_CLOTURER.code, PERMISSIONS.CAISSE_SUPERVISER.code, PERMISSIONS.RAPPORTS_CAISSE.code)
  @AutoriseSiSuspendu()
  imprimer(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.imprimerCloture(u, id);
  }

  @Get('operations')
  @UneDesPermissions(PERMISSIONS.CAISSE_ENCAISSER.code, PERMISSIONS.CAISSE_SUPERVISER.code, PERMISSIONS.RAPPORTS_CAISSE.code)
  operations(@Query() f: RechercheOperationsDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.operations(u, f);
  }
}

@Module({
  imports: [CommandesModule],
  controllers: [PaiementsController, CaisseController],
  providers: [CaisseService],
})
export class CaisseModule {}
