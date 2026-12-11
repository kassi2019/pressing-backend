import { ConfigService } from '@nestjs/config';
import { Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { UtilisateurConnecte } from './utilisateur-connecte';
export interface ContenuJeton {
    sub: number;
    matricule: string;
}
declare const JwtStrategy_base: new (...args: any[]) => Strategy;
export declare class JwtStrategy extends JwtStrategy_base {
    private prisma;
    constructor(config: ConfigService, prisma: PrismaService);
    validate(contenu: ContenuJeton): Promise<UtilisateurConnecte>;
}
export {};
