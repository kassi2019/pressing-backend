"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CODES_FONCTIONNALITES = exports.FONCTIONNALITES = void 0;
exports.lireFonctionnalites = lireFonctionnalites;
exports.ecrireFonctionnalites = ecrireFonctionnalites;
exports.permissionsHorsForfait = permissionsHorsForfait;
exports.avecFonctionnalites = avecFonctionnalites;
const permissions_1 = require("./permissions");
const P = permissions_1.PERMISSIONS;
exports.FONCTIONNALITES = {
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
};
exports.CODES_FONCTIONNALITES = Object.keys(exports.FONCTIONNALITES);
function lireFonctionnalites(texte) {
    return (texte ?? '')
        .split(',')
        .map((c) => c.trim())
        .filter((c) => exports.CODES_FONCTIONNALITES.includes(c));
}
function ecrireFonctionnalites(codes) {
    return exports.CODES_FONCTIONNALITES.filter((c) => codes.includes(c)).join(',');
}
function permissionsHorsForfait(incluses) {
    return Object.values(exports.FONCTIONNALITES)
        .filter((f) => !incluses.includes(f.code))
        .flatMap((f) => [...f.permissions]);
}
function avecFonctionnalites(objet) {
    return { ...objet, fonctionnalites: lireFonctionnalites(objet.fonctionnalites) };
}
//# sourceMappingURL=fonctionnalites.js.map