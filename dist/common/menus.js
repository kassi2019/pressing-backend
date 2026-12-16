"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CODES_MENUS = exports.MENUS_AFFECTABLES = void 0;
exports.permissionsDesMenus = permissionsDesMenus;
const permissions_1 = require("./permissions");
const P = permissions_1.PERMISSIONS;
exports.MENUS_AFFECTABLES = [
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
exports.CODES_MENUS = exports.MENUS_AFFECTABLES.map((m) => m.code);
function permissionsDesMenus(codes) {
    const set = new Set();
    for (const m of exports.MENUS_AFFECTABLES)
        if (codes.includes(m.code))
            m.permissions.forEach((p) => set.add(p));
    return [...set];
}
//# sourceMappingURL=menus.js.map