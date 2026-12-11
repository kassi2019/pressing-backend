export declare class ConnexionDto {
    matricule: string;
    motDePasse: string;
}
export declare class RenouvellementDto {
    jetonRenouvellement: string;
}
export declare const REGLE_MOT_DE_PASSE: RegExp;
export declare const MESSAGE_MOT_DE_PASSE = "Le mot de passe doit contenir au moins 8 caract\u00E8res, dont une lettre et un chiffre";
export declare class ChangerMotDePasseDto {
    ancienMotDePasse: string;
    nouveauMotDePasse: string;
}
