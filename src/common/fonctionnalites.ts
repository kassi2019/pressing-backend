/**
 * =============================================================================
 * FONCTIONNALITÉS INCLUSES SELON LE FORFAIT (offre commerciale)
 * =============================================================================
 * Source : courrier pressing/Offre_commerciale_PRESSING_SMART_CI.docx
 *   - STARTER  : fonctionnalités de base (clients, vêtements, commandes,
 *                traitements, paiements, reçus, historique, utilisateurs) ;
 *   - BUSINESS : + statistiques et tableaux de bord, recettes journalières et
 *                rapports financiers, réclamations ;
 *   - PREMIUM  : + plusieurs agences (limite d'agences vide), livraisons.
 *
 * Chaque formule porte la liste des fonctionnalités OPTIONNELLES qu'elle
 * inclut ; cette liste est copiée dans l'abonnement à la souscription, comme
 * le prix et les limites (voir common/abonnement.ts).
 *
 * Effet : les permissions d'une fonctionnalité non incluse sont retirées de
 * l'utilisateur connecté (auth/utilisateur-connecte.ts). Les menus
 * correspondants disparaissent et l'API refuse l'accès, sans autre code.
 * Seulement si les abonnements sont actifs (ABONNEMENTS_ACTIFS=true) et que
 * le pressing a un abonnement en cours.
 *
 * ➜ Garder la liste alignée avec pressing-frontend/src/utils/fonctionnalites.js
 * =============================================================================
 */
import { PERMISSIONS } from './permissions';

const P = PERMISSIONS;

export const FONCTIONNALITES = {
  TABLEAU_DE_BORD: {
    code: 'TABLEAU_DE_BORD',
    libelle: 'Statistiques et tableaux de bord',
    permissions: [P.TABLEAU_DE_BORD_VOIR.code],
  },
  RAPPORTS: {
    code: 'RAPPORTS',
    libelle: 'Suivi des recettes journalières et rapports financiers',
    permissions: [P.RAPPORTS_FINANCIERS.code, P.RAPPORTS_CAISSE.code],
  },
  RECLAMATIONS: {
    code: 'RECLAMATIONS',
    libelle: 'Gestion des réclamations',
    permissions: [P.RECLAMATIONS_VOIR.code, P.RECLAMATIONS_GERER.code],
  },
  LIVRAISONS: {
    code: 'LIVRAISONS',
    libelle: 'Gestion des livraisons',
    permissions: [P.LIVRAISONS_VOIR.code, P.LIVRAISONS_CONFIRMER.code],
  },
} as const;

export const CODES_FONCTIONNALITES: string[] = Object.keys(FONCTIONNALITES);

/** « TABLEAU_DE_BORD,RAPPORTS » → ['TABLEAU_DE_BORD', 'RAPPORTS'] (codes inconnus ignorés). */
export function lireFonctionnalites(texte: string | null | undefined): string[] {
  return (texte ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter((c) => CODES_FONCTIONNALITES.includes(c));
}

/** Liste → texte stocké en base, sans doublon, dans l'ordre du catalogue. */
export function ecrireFonctionnalites(codes: string[]): string {
  return CODES_FONCTIONNALITES.filter((c) => codes.includes(c)).join(',');
}

/** Permissions à retirer quand seules ces fonctionnalités sont incluses. */
export function permissionsHorsForfait(incluses: string[]): string[] {
  return Object.values(FONCTIONNALITES)
    .filter((f) => !incluses.includes(f.code))
    .flatMap((f) => [...f.permissions]);
}

/** Remplace le texte « fonctionnalites » d'une formule ou d'un abonnement par la liste de codes. */
export function avecFonctionnalites<T extends { fonctionnalites: string }>(objet: T): Omit<T, 'fonctionnalites'> & { fonctionnalites: string[] } {
  return { ...objet, fonctionnalites: lireFonctionnalites(objet.fonctionnalites) };
}
