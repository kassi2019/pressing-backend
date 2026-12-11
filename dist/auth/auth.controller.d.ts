import type { Request } from 'express';
import { AuthService } from './auth.service';
import { ChangerMotDePasseDto, ConnexionDto, RenouvellementDto } from './auth.dto';
import { UtilisateurConnecte } from './utilisateur-connecte';
export declare class AuthController {
    private auth;
    constructor(auth: AuthService);
    connexion(dto: ConnexionDto, req: Request): Promise<import("../common/reponse").ReponseAvecMessage<{
        jetonAcces: string;
        jetonRenouvellement: string;
        utilisateur: UtilisateurConnecte;
    }>>;
    renouveler(dto: RenouvellementDto, req: Request): Promise<{
        jetonAcces: string;
        jetonRenouvellement: string;
        utilisateur: UtilisateurConnecte;
    }>;
    deconnexion(dto: Partial<RenouvellementDto>, utilisateur: UtilisateurConnecte, req: Request): Promise<import("../common/reponse").ReponseAvecMessage<any>>;
    moi(utilisateur: UtilisateurConnecte): UtilisateurConnecte;
    changerMotDePasse(dto: ChangerMotDePasseDto, utilisateur: UtilisateurConnecte, req: Request): Promise<import("../common/reponse").ReponseAvecMessage<any>>;
}
