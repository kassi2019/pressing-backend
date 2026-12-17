/**
 * =============================================================================
 * LIMITES D'ABONNEMENT (cahier §5.10)
 * =============================================================================
 * Une formule fixe les frais d'acquisition, le prix d'une période
 * d'abonnement (dureeMois, 2 mois dans l'offre commerciale), les
 * fonctionnalités incluses (common/fonctionnalites.ts) et peut limiter le
 * nombre d'agences actives, d'utilisateurs actifs et de commandes par mois
 * (null = illimité). Les fonctions de limite sont appelées avant chaque création.
 *
 * Les limites viennent de l'ABONNEMENT, pas de la formule : à la souscription,
 * le prix et les limites de la formule sont copiés dans l'abonnement
 * (conditionsFormule). Modifier une formule ne change donc pas les
 * abonnements en cours ; les nouvelles conditions s'appliquent aux nouvelles
 * souscriptions et aux renouvellements.
 *
 * INTERRUPTEUR : ABONNEMENTS_ACTIFS=true dans le .env active la gestion des
 * abonnements. Absent ou autre valeur : abonnements en veille (pas de formule
 * à la création d'un pressing, pas de blocage à l'expiration, pas de limites).
 * =============================================================================
 */
import { ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { STATUT_ABONNEMENT, STATUT_COMMANDE } from './constantes';

type Client = Prisma.TransactionClient;

/** Gestion des abonnements activée ? (ABONNEMENTS_ACTIFS=true dans le .env) */
export const abonnementsActifs = () => process.env.ABONNEMENTS_ACTIFS === 'true';

/**
 * Conditions à copier dans un nouvel abonnement : prix et durée d'une période,
 * fonctionnalités incluses, limites. Les frais d'acquisition sont fixés à part
 * (payés une seule fois, à la 1re souscription).
 */
export function conditionsFormule(formule: {
  prixAbonnement: Prisma.Decimal | number;
  dureeMois: number;
  fonctionnalites: string;
  maxAgences: number | null;
  maxUtilisateurs: number | null;
  maxCommandesParMois: number | null;
}) {
  return {
    prixAbonnement: formule.prixAbonnement,
    dureeMois: formule.dureeMois,
    fonctionnalites: formule.fonctionnalites,
    maxAgences: formule.maxAgences,
    maxUtilisateurs: formule.maxUtilisateurs,
    maxCommandesParMois: formule.maxCommandesParMois,
  };
}

/** Abonnement en cours du pressing, avec le libellé de sa formule (null si aucun). */
export async function abonnementEnCours(prisma: Client, pressingId: number) {
  const maintenant = new Date();
  return prisma.abonnement.findFirst({
    where: {
      pressingId,
      statut: STATUT_ABONNEMENT.ACTIF,
      debutLe: { lte: maintenant },
      OR: [{ finLe: null }, { finLe: { gte: maintenant } }],
    },
    orderBy: { debutLe: 'desc' },
    include: { formule: { select: { code: true, libelle: true } } },
  });
}

export async function verifierLimiteAgences(prisma: Client, pressingId: number) {
  if (!abonnementsActifs()) return;
  const abonnement = await abonnementEnCours(prisma, pressingId);
  if (abonnement?.maxAgences == null) return;
  const nombre = await prisma.agence.count({ where: { pressingId, actif: true } });
  if (nombre >= abonnement.maxAgences) {
    throw new ForbiddenException(
      `Votre formule « ${abonnement.formule.libelle} » est limitée à ${abonnement.maxAgences} agence(s) active(s).`,
    );
  }
}

export async function verifierLimiteUtilisateurs(prisma: Client, pressingId: number) {
  if (!abonnementsActifs()) return;
  const abonnement = await abonnementEnCours(prisma, pressingId);
  if (abonnement?.maxUtilisateurs == null) return;
  const nombre = await prisma.utilisateur.count({ where: { pressingId, actif: true } });
  if (nombre >= abonnement.maxUtilisateurs) {
    throw new ForbiddenException(
      `Votre formule « ${abonnement.formule.libelle} » est limitée à ${abonnement.maxUtilisateurs} utilisateur(s) actif(s).`,
    );
  }
}

/** Début du mois en cours (UTC = heure d'Abidjan). */
export function debutDuMois(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

/**
 * Commandes du mois civil, toutes agences confondues. Les commandes annulées
 * ne sont pas comptées.
 */
export async function verifierLimiteCommandes(prisma: Client, pressingId: number) {
  if (!abonnementsActifs()) return;
  const abonnement = await abonnementEnCours(prisma, pressingId);
  if (abonnement?.maxCommandesParMois == null) return;
  const nombre = await prisma.commande.count({
    where: { pressingId, deposeLe: { gte: debutDuMois() }, statut: { not: STATUT_COMMANDE.CANCELLED } },
  });
  if (nombre >= abonnement.maxCommandesParMois) {
    throw new ForbiddenException(
      `Votre formule « ${abonnement.formule.libelle} » est limitée à ${abonnement.maxCommandesParMois} commandes par mois : ` +
        'limite atteinte. Contactez le support pour passer à une formule supérieure.',
    );
  }
}
