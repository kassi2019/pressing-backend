"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROLE_TOUTES_AGENCES = exports.ROLES_STANDARDS = exports.PERMISSIONS_ADMIN_PLATEFORME = exports.PERMISSIONS = void 0;
exports.PERMISSIONS = {
    PLATEFORME_PRESSINGS: { code: 'plateforme.pressings', libelle: 'Gérer les pressings abonnés', module: 'plateforme' },
    PLATEFORME_ABONNEMENTS: { code: 'plateforme.abonnements', libelle: 'Gérer les formules et abonnements', module: 'plateforme' },
    PARAMETRES_GERER: { code: 'parametres.gerer', libelle: 'Paramétrer le pressing et ses agences', module: 'parametres' },
    UTILISATEURS_GERER: { code: 'utilisateurs.gerer', libelle: 'Gérer les utilisateurs et leurs rôles', module: 'parametres' },
    AUDIT_VOIR: { code: 'audit.voir', libelle: "Consulter le journal d'audit", module: 'parametres' },
    TABLEAU_DE_BORD_VOIR: { code: 'tableau_de_bord.voir', libelle: 'Voir le tableau de bord', module: 'tableau_de_bord' },
    CATALOGUE_VOIR: { code: 'catalogue.voir', libelle: 'Consulter le catalogue et les tarifs', module: 'catalogue' },
    CATALOGUE_GERER: { code: 'catalogue.gerer', libelle: 'Modifier le catalogue et les tarifs', module: 'catalogue' },
    CLIENTS_VOIR: { code: 'clients.voir', libelle: 'Rechercher et consulter les clients', module: 'clients' },
    CLIENTS_GERER: { code: 'clients.gerer', libelle: 'Créer et modifier les clients', module: 'clients' },
    COMMANDES_VOIR: { code: 'commandes.voir', libelle: 'Consulter les commandes', module: 'commandes' },
    COMMANDES_CREER: { code: 'commandes.creer', libelle: 'Créer une commande (réception)', module: 'commandes' },
    COMMANDES_MODIFIER: { code: 'commandes.modifier', libelle: 'Modifier les vêtements avant démarrage', module: 'commandes' },
    COMMANDES_ANNULER: { code: 'commandes.annuler', libelle: 'Annuler une commande', module: 'commandes' },
    COMMANDES_REMISE: { code: 'commandes.remise', libelle: 'Accorder une remise exceptionnelle', module: 'commandes' },
    COMMANDES_ARTICLE_LIBRE: { code: 'commandes.article_libre', libelle: 'Ajouter un article hors catalogue (prix libre)', module: 'commandes' },
    PRODUCTION_VOIR: { code: 'production.voir', libelle: "Voir l'atelier et les vêtements", module: 'production' },
    PRODUCTION_MODIFIER: { code: 'production.modifier', libelle: 'Changer le statut des vêtements (scan ou manuel)', module: 'production' },
    CAISSE_ENCAISSER: { code: 'caisse.encaisser', libelle: 'Encaisser avances et soldes', module: 'caisse' },
    CAISSE_REMBOURSER: { code: 'caisse.rembourser', libelle: 'Rembourser / annuler un paiement', module: 'caisse' },
    CAISSE_CLOTURER: { code: 'caisse.cloturer', libelle: 'Ouvrir et clôturer sa caisse', module: 'caisse' },
    CAISSE_SUPERVISER: { code: 'caisse.superviser', libelle: "Voir et clôturer les caisses de toute l'équipe", module: 'caisse' },
    RETRAITS_CONFIRMER: { code: 'retraits.confirmer', libelle: 'Confirmer le retrait des vêtements', module: 'retraits' },
    RETRAITS_CREDIT: { code: 'retraits.credit', libelle: 'Remettre des vêtements sans solde réglé (crédit autorisé)', module: 'retraits' },
    LIVRAISONS_VOIR: { code: 'livraisons.voir', libelle: 'Voir les livraisons affectées', module: 'livraisons' },
    LIVRAISONS_CONFIRMER: { code: 'livraisons.confirmer', libelle: 'Confirmer une livraison', module: 'livraisons' },
    RECLAMATIONS_VOIR: { code: 'reclamations.voir', libelle: 'Consulter les réclamations', module: 'reclamations' },
    RECLAMATIONS_GERER: { code: 'reclamations.gerer', libelle: 'Créer et traiter les réclamations', module: 'reclamations' },
    RAPPORTS_FINANCIERS: { code: 'rapports.financiers', libelle: 'Voir tous les rapports financiers', module: 'rapports' },
    RAPPORTS_CAISSE: { code: 'rapports.caisse', libelle: 'Voir les rapports de caisse', module: 'rapports' },
    IMPRESSION_REIMPRIMER: { code: 'impression.reimprimer', libelle: 'Réimprimer un ticket (duplicata)', module: 'impression' },
};
const P = exports.PERMISSIONS;
const tout = Object.values(P).map((p) => p.code);
const toutPressing = tout.filter((c) => !c.startsWith('plateforme.'));
exports.PERMISSIONS_ADMIN_PLATEFORME = [P.PLATEFORME_PRESSINGS.code, P.PLATEFORME_ABONNEMENTS.code];
exports.ROLES_STANDARDS = [
    {
        code: 'GERANT',
        libelle: 'Propriétaire / gérant',
        description: 'Paramètre son pressing, ses agences, tarifs et utilisateurs ; voit tous les rapports.',
        permissions: toutPressing,
    },
    {
        code: 'RESPONSABLE',
        libelle: "Responsable d'agence",
        description: "Gère l'activité de ses agences : équipes, production et clôture.",
        permissions: toutPressing.filter((c) => ![P.PARAMETRES_GERER.code, P.UTILISATEURS_GERER.code, P.CATALOGUE_GERER.code].includes(c)),
    },
    {
        code: 'RECEPTIONNISTE',
        libelle: 'Réceptionniste',
        description: 'Crée clients et commandes, imprime les tickets, encaisse selon ses droits.',
        permissions: [
            P.TABLEAU_DE_BORD_VOIR.code,
            P.CATALOGUE_VOIR.code,
            P.CLIENTS_VOIR.code,
            P.CLIENTS_GERER.code,
            P.COMMANDES_VOIR.code,
            P.COMMANDES_CREER.code,
            P.COMMANDES_MODIFIER.code,
            P.CAISSE_ENCAISSER.code,
            P.CAISSE_CLOTURER.code,
            P.RETRAITS_CONFIRMER.code,
            P.RECLAMATIONS_VOIR.code,
            P.RECLAMATIONS_GERER.code,
            P.IMPRESSION_REIMPRIMER.code,
        ],
    },
    {
        code: 'PRODUCTION',
        libelle: 'Agent de production',
        description: 'Consulte les tâches, scanne les vêtements, change les étapes autorisées.',
        permissions: [P.PRODUCTION_VOIR.code, P.PRODUCTION_MODIFIER.code, P.CATALOGUE_VOIR.code],
    },
    {
        code: 'CAISSIER',
        libelle: 'Caissier',
        description: 'Encaisse, enregistre avances et soldes, édite les reçus, clôture sa caisse.',
        permissions: [
            P.TABLEAU_DE_BORD_VOIR.code,
            P.CLIENTS_VOIR.code,
            P.COMMANDES_VOIR.code,
            P.CAISSE_ENCAISSER.code,
            P.CAISSE_CLOTURER.code,
            P.RAPPORTS_CAISSE.code,
            P.IMPRESSION_REIMPRIMER.code,
        ],
    },
    {
        code: 'LIVREUR',
        libelle: 'Livreur',
        description: 'Voit les livraisons qui lui sont affectées et confirme la remise.',
        permissions: [P.LIVRAISONS_VOIR.code, P.LIVRAISONS_CONFIRMER.code],
    },
];
exports.ROLE_TOUTES_AGENCES = 'GERANT';
//# sourceMappingURL=permissions.js.map