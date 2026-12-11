import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from './utilisateur-connecte';
export interface InfosClient {
    adresseIp?: string;
    navigateur?: string;
}
export declare class AuthService {
    private prisma;
    private jwt;
    private config;
    private audit;
    constructor(prisma: PrismaService, jwt: JwtService, config: ConfigService, audit: AuditService);
    connecter(matriculeSaisi: string, motDePasse: string, client: InfosClient): Promise<{
        jetonAcces: string;
        jetonRenouvellement: string;
        idJeton: number;
        utilisateur: UtilisateurConnecte;
    }>;
    renouveler(jeton: string, client: InfosClient): Promise<{
        jetonAcces: string;
        jetonRenouvellement: string;
        idJeton: number;
        utilisateur: UtilisateurConnecte;
    }>;
    deconnecter(jeton: string | undefined, utilisateur: UtilisateurConnecte, client: InfosClient): Promise<void>;
    changerMotDePasse(utilisateur: UtilisateurConnecte, ancien: string, nouveau: string, client: InfosClient): Promise<void>;
    private ouvrirSession;
    private noterEchec;
    private revoquerToutesLesSessions;
}
