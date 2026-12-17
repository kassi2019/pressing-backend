export declare const FONCTIONNALITES: {
    readonly TABLEAU_DE_BORD: {
        readonly code: "TABLEAU_DE_BORD";
        readonly libelle: "Statistiques et tableaux de bord";
        readonly permissions: readonly ["tableau_de_bord.voir"];
    };
    readonly RAPPORTS: {
        readonly code: "RAPPORTS";
        readonly libelle: "Suivi des recettes journalières et rapports financiers";
        readonly permissions: readonly ["rapports.financiers", "rapports.caisse"];
    };
    readonly RECLAMATIONS: {
        readonly code: "RECLAMATIONS";
        readonly libelle: "Gestion des réclamations";
        readonly permissions: readonly ["reclamations.voir", "reclamations.gerer"];
    };
    readonly LIVRAISONS: {
        readonly code: "LIVRAISONS";
        readonly libelle: "Gestion des livraisons";
        readonly permissions: readonly ["livraisons.voir", "livraisons.confirmer"];
    };
};
export declare const CODES_FONCTIONNALITES: string[];
export declare function lireFonctionnalites(texte: string | null | undefined): string[];
export declare function ecrireFonctionnalites(codes: string[]): string;
export declare function permissionsHorsForfait(incluses: string[]): string[];
export declare function avecFonctionnalites<T extends {
    fonctionnalites: string;
}>(objet: T): Omit<T, 'fonctionnalites'> & {
    fonctionnalites: string[];
};
