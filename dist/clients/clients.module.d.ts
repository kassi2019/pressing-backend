import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class CreerClientDto {
    nomComplet: string;
    telephone: string;
    email?: string;
    adresse?: string;
    notes?: string;
    ignorerDoublon?: boolean;
}
declare const ModifierClientDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreerClientDto>>;
export declare class ModifierClientDto extends ModifierClientDto_base {
    archive?: boolean;
}
export declare class ClientsService {
    private prisma;
    private audit;
    constructor(prisma: PrismaService, audit: AuditService);
    rechercher(u: UtilisateurConnecte, recherche?: string, archives?: boolean): Promise<{
        nbCommandes: number;
        soldeDu: number;
        creeLe: Date;
        id: number;
        telephone: string;
        email: string;
        adresse: string;
        notes: string;
        nomComplet: string;
        archive: boolean;
    }[]>;
    fiche(u: UtilisateurConnecte, id: number): Promise<{
        commandes: {
            agence: {
                nom: string;
            };
            id: number;
            statut: string;
            _count: {
                vetements: number;
            };
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date;
            priorite: string;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
        }[];
        nbReclamations: number;
        reclamations: {
            commande: {
                id: number;
                numero: string;
            };
            creeLe: Date;
            id: number;
            statut: string;
            description: string;
            type: string;
        }[];
        soldeDu: number;
        totalDepense: number;
        creeLe: Date;
        id: number;
        telephone: string;
        email: string;
        adresse: string;
        notes: string;
        nomComplet: string;
        archive: boolean;
    }>;
    creer(u: UtilisateurConnecte, dto: CreerClientDto): Promise<{
        creeLe: Date;
        id: number;
        telephone: string;
        email: string;
        adresse: string;
        notes: string;
        nomComplet: string;
        archive: boolean;
    }>;
    modifier(u: UtilisateurConnecte, id: number, dto: ModifierClientDto): Promise<{
        creeLe: Date;
        id: number;
        telephone: string;
        email: string;
        adresse: string;
        notes: string;
        nomComplet: string;
        archive: boolean;
    }>;
    private telephoneValide;
}
export declare class ClientsController {
    private service;
    constructor(service: ClientsService);
    rechercher(u: UtilisateurConnecte, recherche?: string, archives?: string): Promise<{
        nbCommandes: number;
        soldeDu: number;
        creeLe: Date;
        id: number;
        telephone: string;
        email: string;
        adresse: string;
        notes: string;
        nomComplet: string;
        archive: boolean;
    }[]>;
    fiche(id: number, u: UtilisateurConnecte): Promise<{
        commandes: {
            agence: {
                nom: string;
            };
            id: number;
            statut: string;
            _count: {
                vetements: number;
            };
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date;
            priorite: string;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
        }[];
        nbReclamations: number;
        reclamations: {
            commande: {
                id: number;
                numero: string;
            };
            creeLe: Date;
            id: number;
            statut: string;
            description: string;
            type: string;
        }[];
        soldeDu: number;
        totalDepense: number;
        creeLe: Date;
        id: number;
        telephone: string;
        email: string;
        adresse: string;
        notes: string;
        nomComplet: string;
        archive: boolean;
    }>;
    creer(dto: CreerClientDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        telephone: string;
        email: string;
        adresse: string;
        notes: string;
        nomComplet: string;
        archive: boolean;
    }>>;
    modifier(id: number, dto: ModifierClientDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        telephone: string;
        email: string;
        adresse: string;
        notes: string;
        nomComplet: string;
        archive: boolean;
    }>>;
}
export declare class ClientsModule {
}
export {};
