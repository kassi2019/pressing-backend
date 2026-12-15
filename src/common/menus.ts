/**
 * =============================================================================
 * CATALOGUE DES MENUS AFFECTABLES À UN UTILISATEUR
 * =============================================================================
 * Par défaut, un utilisateur voit les menus que ses RÔLES autorisent.
 * Le gérant peut aussi choisir, utilisateur par utilisateur, la liste exacte
 * des menus visibles (table utilisateurs_menus) :
 *   - aucune ligne        → menus selon les rôles (comportement par défaut) ;
 *   - au moins une ligne  → seuls ces menus apparaissent, et chaque menu coché
 *                           accorde les permissions nécessaires pour l'utiliser
 *                           (en plus de celles des rôles).
 *
 * Les codes correspondent aux « nom » des entrées de
 * pressing-frontend/src/config/menu.js : garder les deux listes alignées.
 * Les menus de la plateforme (éditeur SaaS) ne sont jamais affectables.
 * =============================================================================
 */
import { PERMISSIONS } from './permissions';

const P = PERMISSIONS;

export interface MenuAffectable {
  code: string;
  libelle: string;
  section: string;
  /** Permissions accordées quand le menu est affecté à l'utilisateur */
  permissions: string[];
}

export const MENUS_AFFECTABLES: MenuAffectable[] = [
  { code: 'tableau-de-bord', libelle: 'Tableau de bord', section: 'Activité', permissions: [P.TABLEAU_DE_BORD_VOIR.code] },
  {
    code: 'reception', libelle: 'Nouvelle commande', section: 'Activité',
    permissions: [P.COMMANDES_CREER.code, P.COMMANDES_VOIR.code, P.CLIENTS_VOIR.code, P.CLIENTS_GERER.code, P.CATALOGUE_VOIR.code],
  },
  { code: 'commandes', libelle: 'Commandes', section: 'Activité', permissions: [P.COMMANDES_VOIR.code] },
  { code: 'atelier', libelle: 'Atelier', section: 'Activité', permissions: [P.PRODUCTION_VOIR.code, P.PRODUCTION_MODIFIER.code] },
  { code: 'scanner', libelle: 'Scanner QR', section: 'Activité', permissions: [P.PRODUCTION_VOIR.code, P.PRODUCTION_MODIFIER.code] },
  {
    code: 'caisse', libelle: 'Caisse', section: 'Activité',
    permissions: [P.CAISSE_ENCAISSER.code, P.CAISSE_CLOTURER.code, P.COMMANDES_VOIR.code, P.CLIENTS_VOIR.code],
  },
  { code: 'retraits', libelle: 'Retraits', section: 'Activité', permissions: [P.RETRAITS_CONFIRMER.code, P.COMMANDES_VOIR.code] },
  { code: 'livraisons', libelle: 'Livraisons', section: 'Activité', permissions: [P.LIVRAISONS_VOIR.code, P.LIVRAISONS_CONFIRMER.code] },
  { code: 'reclamations', libelle: 'Réclamations', section: 'Activité', permissions: [P.RECLAMATIONS_VOIR.code, P.RECLAMATIONS_GERER.code, P.COMMANDES_VOIR.code] },
  { code: 'clients', libelle: 'Clients', section: 'Activité', permissions: [P.CLIENTS_VOIR.code, P.CLIENTS_GERER.code] },
  { code: 'catalogue', libelle: 'Catalogue et tarifs', section: 'Gestion', permissions: [P.CATALOGUE_VOIR.code] },
  { code: 'rapports', libelle: 'Rapports', section: 'Gestion', permissions: [P.RAPPORTS_CAISSE.code] },
  { code: 'mon-pressing', libelle: 'Mon pressing', section: 'Paramètres', permissions: [P.PARAMETRES_GERER.code] },
  { code: 'agences', libelle: 'Agences', section: 'Paramètres', permissions: [P.PARAMETRES_GERER.code] },
  { code: 'utilisateurs', libelle: 'Utilisateurs', section: 'Paramètres', permissions: [P.UTILISATEURS_GERER.code] },
  { code: 'imprimante-poste', libelle: 'Imprimante de ce poste', section: 'Paramètres', permissions: [] },
];

export const CODES_MENUS = MENUS_AFFECTABLES.map((m) => m.code);

/** Permissions accordées par une liste de menus. */
export function permissionsDesMenus(codes: string[]): string[] {
  const set = new Set<string>();
  for (const m of MENUS_AFFECTABLES) if (codes.includes(m.code)) m.permissions.forEach((p) => set.add(p));
  return [...set];
}
