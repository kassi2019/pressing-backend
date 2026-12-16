/**
 * =============================================================================
 * CONSTANTES MÉTIER
 * =============================================================================
 * SQL Server ne gère pas les "enum" avec Prisma : les statuts sont stockés
 * comme du texte. Les valeurs autorisées sont listées ici (et contrôlées en
 * base par les contraintes CHECK de la migration « contraintes_metier »).
 *
 * Les codes de statut des commandes et vêtements sont ceux proposés par le
 * cahier des charges (§4.3) ; leur libellé français est affiché à l'écran.
 * =============================================================================
 */

/** Statut d'un pressing (abonné de la plateforme). */
export const STATUT_PRESSING = {
  ACTIF: 'ACTIF',
  SUSPENDU: 'SUSPENDU', // ne peut plus créer d'opérations (données conservées)
  FERME: 'FERME', // plus aucune connexion possible
} as const;

/**
 * Circuit de traitement d'un pressing (réglage général, « Mon pressing ») :
 *   SIMPLE  : dépôt → retrait, sans atelier (une personne saisit tout) ;
 *   COMPLET : dépôt → atelier (tri, lavage, repassage…) → prêt → retrait.
 */
export const MODE_CIRCUIT = {
  SIMPLE: 'SIMPLE',
  COMPLET: 'COMPLET',
} as const;
export type ModeCircuit = (typeof MODE_CIRCUIT)[keyof typeof MODE_CIRCUIT];

/**
 * Imprimante des reçus du pressing (choisie par l'administrateur de la plateforme) :
 *   THERMIQUE : rouleau 80 / 58 mm ;
 *   A4        : un reçu par demi-feuille A4 (A5 paysage), au plus 8 lignes
 *               d'articles par reçu, ligne de découpe entre les deux moitiés.
 */
export const TYPE_IMPRIMANTE = {
  THERMIQUE: 'THERMIQUE',
  A4: 'A4',
} as const;

/** Statut d'un abonnement. */
export const STATUT_ABONNEMENT = {
  ACTIF: 'ACTIF',
  EXPIRE: 'EXPIRE',
  RESILIE: 'RESILIE',
} as const;

/** Statuts d'un vêtement dans le circuit de production (§4.3). */
export const STATUT_VETEMENT = {
  RECEIVED: 'RECEIVED', // Réceptionné
  SORTING: 'SORTING', // Tri
  QUEUED: 'QUEUED', // En attente de traitement
  CLEANING: 'CLEANING', // Lavage / nettoyage
  DRYING: 'DRYING', // Séchage
  IRONING: 'IRONING', // Repassage
  QUALITY_CHECK: 'QUALITY_CHECK', // Contrôle qualité
  PACKAGING: 'PACKAGING', // Emballage
  READY: 'READY', // Prêt au retrait
  DELIVERED: 'DELIVERED', // Remis au client
  ON_HOLD: 'ON_HOLD', // Incident (bloqué, motif obligatoire)
  CANCELLED: 'CANCELLED', // Annulé
} as const;

/** Statuts d'une commande. */
export const STATUT_COMMANDE = {
  RECEIVED: 'RECEIVED', // Réceptionnée
  IN_PROGRESS: 'IN_PROGRESS', // En production
  READY: 'READY', // Prête (tous les vêtements prêts)
  PARTIALLY_DELIVERED: 'PARTIALLY_DELIVERED', // Retrait partiel
  DELIVERED: 'DELIVERED', // Remise au client
  CANCELLED: 'CANCELLED', // Annulée
} as const;

/** Statuts considérés comme « en production » pour le tableau de bord. */
export const STATUTS_EN_PRODUCTION = [
  STATUT_VETEMENT.SORTING,
  STATUT_VETEMENT.QUEUED,
  STATUT_VETEMENT.CLEANING,
  STATUT_VETEMENT.DRYING,
  STATUT_VETEMENT.IRONING,
  STATUT_VETEMENT.QUALITY_CHECK,
  STATUT_VETEMENT.PACKAGING,
];

export const PRIORITE = { NORMAL: 'NORMAL', EXPRESS: 'EXPRESS' } as const;

export const TYPE_PAIEMENT = { PAIEMENT: 'PAIEMENT', REMBOURSEMENT: 'REMBOURSEMENT' } as const;

export const MOYEN_PAIEMENT = {
  ESPECES: 'ESPECES',
  MOBILE_MONEY: 'MOBILE_MONEY', // déclaré (pas de rapprochement automatique en V1)
  CARTE: 'CARTE',
  AUTRE: 'AUTRE',
} as const;

/** Préfixe des matricules des administrateurs de la plateforme. */
export const PREFIXE_MATRICULE_ADMIN = 'ADM';

/** Types de réclamation (cahier §4.5). */
export const TYPE_RECLAMATION = {
  DOMMAGE: 'DOMMAGE', // vêtement abîmé (tache, déchirure, décoloration…)
  PERTE: 'PERTE', // vêtement perdu ou échangé
  RETARD: 'RETARD',
  QUALITE: 'QUALITE', // traitement mal fait (repassage, détachage…)
  FACTURATION: 'FACTURATION',
  AUTRE: 'AUTRE',
} as const;

/**
 * Statuts d'une réclamation :
 *   OUVERTE → EN_COURS → RESOLUE | REJETEE → CLOTUREE
 * Une seule réclamation OUVERTE ou EN_COURS par commande (§10.3).
 */
export const STATUT_RECLAMATION = {
  OUVERTE: 'OUVERTE',
  EN_COURS: 'EN_COURS',
  RESOLUE: 'RESOLUE',
  REJETEE: 'REJETEE',
  CLOTUREE: 'CLOTUREE',
} as const;
export const STATUTS_RECLAMATION_ACTIFS: string[] = [STATUT_RECLAMATION.OUVERTE, STATUT_RECLAMATION.EN_COURS];

/** Nature d'une photo. */
export const TYPE_PHOTO = {
  RECEPTION: 'RECEPTION', // état du vêtement au dépôt
  DEFAUT: 'DEFAUT', // défaut visible signalé
  RECLAMATION: 'RECLAMATION', // pièce jointe d'une réclamation
  REMISE: 'REMISE', // état au moment de la remise
} as const;
