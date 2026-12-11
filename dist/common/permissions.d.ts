export declare const PERMISSIONS: {
    readonly PLATEFORME_PRESSINGS: {
        readonly code: "plateforme.pressings";
        readonly libelle: "Gérer les pressings abonnés";
        readonly module: "plateforme";
    };
    readonly PLATEFORME_ABONNEMENTS: {
        readonly code: "plateforme.abonnements";
        readonly libelle: "Gérer les formules et abonnements";
        readonly module: "plateforme";
    };
    readonly PARAMETRES_GERER: {
        readonly code: "parametres.gerer";
        readonly libelle: "Paramétrer le pressing et ses agences";
        readonly module: "parametres";
    };
    readonly UTILISATEURS_GERER: {
        readonly code: "utilisateurs.gerer";
        readonly libelle: "Gérer les utilisateurs et leurs rôles";
        readonly module: "parametres";
    };
    readonly AUDIT_VOIR: {
        readonly code: "audit.voir";
        readonly libelle: "Consulter le journal d'audit";
        readonly module: "parametres";
    };
    readonly TABLEAU_DE_BORD_VOIR: {
        readonly code: "tableau_de_bord.voir";
        readonly libelle: "Voir le tableau de bord";
        readonly module: "tableau_de_bord";
    };
    readonly CATALOGUE_VOIR: {
        readonly code: "catalogue.voir";
        readonly libelle: "Consulter le catalogue et les tarifs";
        readonly module: "catalogue";
    };
    readonly CATALOGUE_GERER: {
        readonly code: "catalogue.gerer";
        readonly libelle: "Modifier le catalogue et les tarifs";
        readonly module: "catalogue";
    };
    readonly CLIENTS_VOIR: {
        readonly code: "clients.voir";
        readonly libelle: "Rechercher et consulter les clients";
        readonly module: "clients";
    };
    readonly CLIENTS_GERER: {
        readonly code: "clients.gerer";
        readonly libelle: "Créer et modifier les clients";
        readonly module: "clients";
    };
    readonly COMMANDES_VOIR: {
        readonly code: "commandes.voir";
        readonly libelle: "Consulter les commandes";
        readonly module: "commandes";
    };
    readonly COMMANDES_CREER: {
        readonly code: "commandes.creer";
        readonly libelle: "Créer une commande (réception)";
        readonly module: "commandes";
    };
    readonly COMMANDES_MODIFIER: {
        readonly code: "commandes.modifier";
        readonly libelle: "Modifier les vêtements avant démarrage";
        readonly module: "commandes";
    };
    readonly COMMANDES_ANNULER: {
        readonly code: "commandes.annuler";
        readonly libelle: "Annuler une commande";
        readonly module: "commandes";
    };
    readonly COMMANDES_REMISE: {
        readonly code: "commandes.remise";
        readonly libelle: "Accorder une remise exceptionnelle";
        readonly module: "commandes";
    };
    readonly COMMANDES_ARTICLE_LIBRE: {
        readonly code: "commandes.article_libre";
        readonly libelle: "Ajouter un article hors catalogue (prix libre)";
        readonly module: "commandes";
    };
    readonly PRODUCTION_VOIR: {
        readonly code: "production.voir";
        readonly libelle: "Voir l'atelier et les vêtements";
        readonly module: "production";
    };
    readonly PRODUCTION_MODIFIER: {
        readonly code: "production.modifier";
        readonly libelle: "Changer le statut des vêtements (scan ou manuel)";
        readonly module: "production";
    };
    readonly CAISSE_ENCAISSER: {
        readonly code: "caisse.encaisser";
        readonly libelle: "Encaisser avances et soldes";
        readonly module: "caisse";
    };
    readonly CAISSE_REMBOURSER: {
        readonly code: "caisse.rembourser";
        readonly libelle: "Rembourser / annuler un paiement";
        readonly module: "caisse";
    };
    readonly CAISSE_CLOTURER: {
        readonly code: "caisse.cloturer";
        readonly libelle: "Ouvrir et clôturer sa caisse";
        readonly module: "caisse";
    };
    readonly CAISSE_SUPERVISER: {
        readonly code: "caisse.superviser";
        readonly libelle: "Voir et clôturer les caisses de toute l'équipe";
        readonly module: "caisse";
    };
    readonly RETRAITS_CONFIRMER: {
        readonly code: "retraits.confirmer";
        readonly libelle: "Confirmer le retrait des vêtements";
        readonly module: "retraits";
    };
    readonly RETRAITS_CREDIT: {
        readonly code: "retraits.credit";
        readonly libelle: "Remettre des vêtements sans solde réglé (crédit autorisé)";
        readonly module: "retraits";
    };
    readonly LIVRAISONS_VOIR: {
        readonly code: "livraisons.voir";
        readonly libelle: "Voir les livraisons affectées";
        readonly module: "livraisons";
    };
    readonly LIVRAISONS_CONFIRMER: {
        readonly code: "livraisons.confirmer";
        readonly libelle: "Confirmer une livraison";
        readonly module: "livraisons";
    };
    readonly RECLAMATIONS_VOIR: {
        readonly code: "reclamations.voir";
        readonly libelle: "Consulter les réclamations";
        readonly module: "reclamations";
    };
    readonly RECLAMATIONS_GERER: {
        readonly code: "reclamations.gerer";
        readonly libelle: "Créer et traiter les réclamations";
        readonly module: "reclamations";
    };
    readonly RAPPORTS_FINANCIERS: {
        readonly code: "rapports.financiers";
        readonly libelle: "Voir tous les rapports financiers";
        readonly module: "rapports";
    };
    readonly RAPPORTS_CAISSE: {
        readonly code: "rapports.caisse";
        readonly libelle: "Voir les rapports de caisse";
        readonly module: "rapports";
    };
    readonly IMPRESSION_REIMPRIMER: {
        readonly code: "impression.reimprimer";
        readonly libelle: "Réimprimer un ticket (duplicata)";
        readonly module: "impression";
    };
};
export type CodePermission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]['code'];
export declare const PERMISSIONS_ADMIN_PLATEFORME: string[];
export declare const ROLES_STANDARDS: {
    code: string;
    libelle: string;
    description: string;
    permissions: string[];
}[];
export declare const ROLE_TOUTES_AGENCES = "GERANT";
