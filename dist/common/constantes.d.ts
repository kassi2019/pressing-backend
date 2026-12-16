export declare const STATUT_PRESSING: {
    readonly ACTIF: "ACTIF";
    readonly SUSPENDU: "SUSPENDU";
    readonly FERME: "FERME";
};
export declare const MODE_CIRCUIT: {
    readonly SIMPLE: "SIMPLE";
    readonly COMPLET: "COMPLET";
};
export type ModeCircuit = (typeof MODE_CIRCUIT)[keyof typeof MODE_CIRCUIT];
export declare const TYPE_IMPRIMANTE: {
    readonly THERMIQUE: "THERMIQUE";
    readonly A4: "A4";
};
export declare const STATUT_ABONNEMENT: {
    readonly ACTIF: "ACTIF";
    readonly EXPIRE: "EXPIRE";
    readonly RESILIE: "RESILIE";
};
export declare const STATUT_VETEMENT: {
    readonly RECEIVED: "RECEIVED";
    readonly SORTING: "SORTING";
    readonly QUEUED: "QUEUED";
    readonly CLEANING: "CLEANING";
    readonly DRYING: "DRYING";
    readonly IRONING: "IRONING";
    readonly QUALITY_CHECK: "QUALITY_CHECK";
    readonly PACKAGING: "PACKAGING";
    readonly READY: "READY";
    readonly DELIVERED: "DELIVERED";
    readonly ON_HOLD: "ON_HOLD";
    readonly CANCELLED: "CANCELLED";
};
export declare const STATUT_COMMANDE: {
    readonly RECEIVED: "RECEIVED";
    readonly IN_PROGRESS: "IN_PROGRESS";
    readonly READY: "READY";
    readonly PARTIALLY_DELIVERED: "PARTIALLY_DELIVERED";
    readonly DELIVERED: "DELIVERED";
    readonly CANCELLED: "CANCELLED";
};
export declare const STATUTS_EN_PRODUCTION: ("SORTING" | "QUEUED" | "CLEANING" | "DRYING" | "IRONING" | "QUALITY_CHECK" | "PACKAGING")[];
export declare const PRIORITE: {
    readonly NORMAL: "NORMAL";
    readonly EXPRESS: "EXPRESS";
};
export declare const TYPE_PAIEMENT: {
    readonly PAIEMENT: "PAIEMENT";
    readonly REMBOURSEMENT: "REMBOURSEMENT";
};
export declare const MOYEN_PAIEMENT: {
    readonly ESPECES: "ESPECES";
    readonly MOBILE_MONEY: "MOBILE_MONEY";
    readonly CARTE: "CARTE";
    readonly AUTRE: "AUTRE";
};
export declare const PREFIXE_MATRICULE_ADMIN = "ADM";
export declare const TYPE_RECLAMATION: {
    readonly DOMMAGE: "DOMMAGE";
    readonly PERTE: "PERTE";
    readonly RETARD: "RETARD";
    readonly QUALITE: "QUALITE";
    readonly FACTURATION: "FACTURATION";
    readonly AUTRE: "AUTRE";
};
export declare const STATUT_RECLAMATION: {
    readonly OUVERTE: "OUVERTE";
    readonly EN_COURS: "EN_COURS";
    readonly RESOLUE: "RESOLUE";
    readonly REJETEE: "REJETEE";
    readonly CLOTUREE: "CLOTUREE";
};
export declare const STATUTS_RECLAMATION_ACTIFS: string[];
export declare const TYPE_PHOTO: {
    readonly RECEPTION: "RECEPTION";
    readonly DEFAUT: "DEFAUT";
    readonly RECLAMATION: "RECLAMATION";
    readonly REMISE: "REMISE";
};
