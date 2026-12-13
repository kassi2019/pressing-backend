import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class CreerFormuleDto {
    code: string;
    libelle: string;
    prixMensuel: number;
    maxAgences: number | null;
    maxUtilisateurs: number | null;
    maxCommandesParMois: number | null;
}
declare const ModifierFormuleDto_base: import("@nestjs/mapped-types").MappedType<Partial<Omit<CreerFormuleDto, "code">>>;
export declare class ModifierFormuleDto extends ModifierFormuleDto_base {
    actif?: boolean;
}
export declare class FormulesService {
    private prisma;
    private audit;
    constructor(prisma: PrismaService, audit: AuditService);
    lister(): Promise<{
        nbAbonnes: number;
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixMensuel: import("@prisma/client/runtime/library").Decimal;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }[]>;
    creer(admin: UtilisateurConnecte, dto: CreerFormuleDto): Promise<{
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixMensuel: import("@prisma/client/runtime/library").Decimal;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }>;
    modifier(admin: UtilisateurConnecte, id: number, dto: ModifierFormuleDto): Promise<{
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixMensuel: import("@prisma/client/runtime/library").Decimal;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }>;
}
export declare class FormulesController {
    private service;
    constructor(service: FormulesService);
    lister(): Promise<{
        nbAbonnes: number;
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixMensuel: import("@prisma/client/runtime/library").Decimal;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }[]>;
    creer(dto: CreerFormuleDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixMensuel: import("@prisma/client/runtime/library").Decimal;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }>>;
    modifier(id: number, dto: ModifierFormuleDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixMensuel: import("@prisma/client/runtime/library").Decimal;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }>>;
}
export declare class FormulesModule {
}
export {};
