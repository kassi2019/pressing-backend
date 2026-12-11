export declare class EncaisserDto {
    montant: number;
    moyen: string;
    reference?: string;
    montantRecu?: number;
}
export declare class RembourserDto {
    montant: number;
    moyen: string;
    reference?: string;
    motif: string;
}
export declare class OuvrirSessionDto {
    agenceId: number;
    fondDeCaisse: number;
}
export declare class ModifierFondDto {
    fondDeCaisse: number;
}
export declare class CloturerSessionDto {
    montantCompte: number;
    observations?: string;
}
export declare class RechercheSessionsDto {
    agenceId?: number;
    utilisateurId?: number;
    statut?: string;
    du?: string;
    au?: string;
    page?: number;
}
export declare class RechercheOperationsDto {
    agenceId?: number;
    sessionId?: number;
    moyen?: string;
    type?: string;
    du?: string;
    au?: string;
    page?: number;
}
