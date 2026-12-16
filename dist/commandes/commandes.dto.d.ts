export declare class ArticleDto {
    typeVetementId?: number;
    prestationId?: number;
    variante?: string;
    libelle?: string;
    prixUnitaire?: number;
    quantite: number;
    couleur?: string;
    marque?: string;
    taille?: string;
    observations?: string;
    defauts?: string;
}
export declare class AvanceDto {
    montant: number;
    moyen: string;
    reference?: string;
    montantRecu?: number;
}
export declare class CreerCommandeDto {
    agenceId: number;
    clientId: number;
    priorite: string;
    retraitPrevuLe?: string;
    observations?: string;
    articles: ArticleDto[];
    supplementIds?: number[];
    remise?: number;
    motifRemise?: string;
    avance?: AvanceDto;
}
export declare class RechercheCommandesDto {
    recherche?: string;
    statut?: string;
    agenceId?: number;
    du?: string;
    au?: string;
    page?: number;
}
export declare class AnnulerCommandeDto {
    motif: string;
}
export declare const TYPES_DOCUMENT_IMPRIMABLES: readonly ["TICKET_DEPOT", "ETIQUETTE_VETEMENT", "RECU_PAIEMENT", "RECU_RETRAIT"];
export declare class DemanderImpressionDto {
    typeDocument: string;
    referenceId?: number;
}
export declare class ResultatImpressionDto {
    statut: string;
    messageErreur?: string;
    demiFeuilleRestante?: boolean;
}
