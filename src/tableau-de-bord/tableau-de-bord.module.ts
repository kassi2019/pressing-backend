/**
 * =============================================================================
 * TABLEAU DE BORD — GET /api/tableau-de-bord?agenceId=... (écran E02)
 * =============================================================================
 * Cartes : commandes du jour, vêtements en production, commandes prêtes,
 * commandes en retard (RG-013), commandes en attente de retrait (utile en
 * circuit simple), encaissements du jour, ventes des 7 derniers
 * jours, et liste des commandes urgentes ou bloquées.
 *
 * Sans agenceId : toutes les agences autorisées de l'utilisateur.
 * « Aujourd'hui » est calculé en UTC = heure d'Abidjan (UTC+0).
 * =============================================================================
 */
import { Controller, Get, Module, Query } from '@nestjs/common';
import { EntierOptionnelPipe } from '../common/entier-optionnel.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSIONS } from '../common/permissions';
import { PRIORITE, STATUT_COMMANDE, STATUT_VETEMENT, STATUTS_EN_PRODUCTION, TYPE_PAIEMENT } from '../common/constantes';
import { Permissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte, verifierAccesAgence } from '../auth/utilisateur-connecte';

const STATUTS_COMMANDE_OUVERTE = [STATUT_COMMANDE.RECEIVED, STATUT_COMMANDE.IN_PROGRESS, STATUT_COMMANDE.READY, STATUT_COMMANDE.PARTIALLY_DELIVERED];

@Controller('tableau-de-bord')
@Permissions(PERMISSIONS.TABLEAU_DE_BORD_VOIR.code)
export class TableauDeBordController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async indicateurs(
    @UtilisateurCourant() u: UtilisateurConnecte,
    @Query('agenceId', EntierOptionnelPipe) agenceId?: number,
  ) {
    const pressingId = exigerPressing(u);
    if (agenceId) verifierAccesAgence(u, agenceId);
    const agences = agenceId ? [agenceId] : u.agenceIds;

    const debutJour = new Date();
    debutJour.setUTCHours(0, 0, 0, 0);
    const maintenant = new Date();
    const filtreCommande = { pressingId, agenceId: { in: agences } };

    const [commandesDuJour, vetementsEnProduction, commandesPretes, commandesEnRetard, commandesEnAttente, paiementsDuJour, urgentes, bloques] =
      await Promise.all([
        this.prisma.commande.count({ where: { ...filtreCommande, deposeLe: { gte: debutJour }, statut: { not: STATUT_COMMANDE.CANCELLED } } }),
        this.prisma.vetement.count({ where: { pressingId, statut: { in: STATUTS_EN_PRODUCTION }, commande: { agenceId: { in: agences } } } }),
        this.prisma.commande.count({ where: { ...filtreCommande, statut: STATUT_COMMANDE.READY } }),
        this.prisma.commande.count({
          where: { ...filtreCommande, retraitPrevuLe: { lt: maintenant }, statut: { in: [STATUT_COMMANDE.RECEIVED, STATUT_COMMANDE.IN_PROGRESS] } },
        }),
        this.prisma.commande.count({ where: { ...filtreCommande, statut: { in: STATUTS_COMMANDE_OUVERTE } } }),
        this.prisma.paiement.groupBy({
          by: ['moyen', 'type'],
          where: { pressingId, statut: 'CONFIRME', payeLe: { gte: debutJour }, commande: { agenceId: { in: agences } } },
          _sum: { montant: true },
          _count: true,
        }),
        this.prisma.commande.findMany({
          where: {
            ...filtreCommande,
            statut: { in: STATUTS_COMMANDE_OUVERTE },
            OR: [{ priorite: PRIORITE.EXPRESS }, { retraitPrevuLe: { lt: maintenant } }],
          },
          orderBy: { retraitPrevuLe: 'asc' },
          take: 10,
          select: {
            id: true, numero: true, priorite: true, statut: true, retraitPrevuLe: true, solde: true,
            client: { select: { nomComplet: true } },
            agence: { select: { nom: true } },
          },
        }),
        this.prisma.vetement.findMany({
          where: { pressingId, statut: STATUT_VETEMENT.ON_HOLD, commande: { agenceId: { in: agences } } },
          orderBy: { modifieLe: 'asc' },
          take: 10,
          select: { id: true, code: true, libelle: true, motifBlocage: true, modifieLe: true, commande: { select: { id: true, numero: true } } },
        }),
      ]);

    // Encaissements du jour : paiements moins remboursements, par moyen
    const encaissements: Record<string, number> = {};
    let totalEncaisse = 0;
    for (const ligne of paiementsDuJour) {
      const montant = Number(ligne._sum.montant ?? 0) * (ligne.type === TYPE_PAIEMENT.REMBOURSEMENT ? -1 : 1);
      encaissements[ligne.moyen] = (encaissements[ligne.moyen] ?? 0) + montant;
      totalEncaisse += montant;
    }

    return {
      cartes: { commandesDuJour, vetementsEnProduction, commandesPretes, commandesEnRetard, commandesEnAttente, totalEncaisse },
      encaissementsParMoyen: encaissements,
      ventes7Jours: await this.ventes7Jours(pressingId, agences),
      commandesUrgentes: urgentes,
      vetementsBloques: bloques,
    };
  }

  /** Montant des commandes déposées par jour sur les 7 derniers jours. */
  private async ventes7Jours(pressingId: number, agences: number[]) {
    const debut = new Date();
    debut.setUTCHours(0, 0, 0, 0);
    debut.setUTCDate(debut.getUTCDate() - 6);
    const commandes = await this.prisma.commande.findMany({
      where: { pressingId, agenceId: { in: agences }, deposeLe: { gte: debut }, statut: { not: STATUT_COMMANDE.CANCELLED } },
      select: { deposeLe: true, montantTotal: true },
    });
    const jours: { date: string; montant: number; nombre: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(debut);
      d.setUTCDate(debut.getUTCDate() + i);
      jours.push({ date: d.toISOString().slice(0, 10), montant: 0, nombre: 0 });
    }
    for (const c of commandes) {
      const jour = jours.find((j) => j.date === c.deposeLe.toISOString().slice(0, 10));
      if (jour) {
        jour.montant += Number(c.montantTotal);
        jour.nombre += 1;
      }
    }
    return jours;
  }
}

@Module({ controllers: [TableauDeBordController] })
export class TableauDeBordModule {}
