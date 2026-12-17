import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class CreerFormuleDto {
    code: string;
    libelle: string;
    fraisAcquisition: number;
    prixAbonnement: number;
    dureeMois: number;
    fonctionnalites: string[];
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
        prixAbonnement: import("@prisma/client/runtime/library").Decimal;
        dureeMois: number;
        fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
        fonctionnalites: string[];
    }[]>;
    creer(admin: UtilisateurConnecte, dto: CreerFormuleDto): Promise<Omit<{
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixAbonnement: import("@prisma/client/runtime/library").Decimal;
        dureeMois: number;
        fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
        fonctionnalites: string;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }, "fonctionnalites"> & {
        fonctionnalites: string[];
    }>;
    modifier(admin: UtilisateurConnecte, id: number, dto: ModifierFormuleDto): Promise<Omit<{
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixAbonnement: import("@prisma/client/runtime/library").Decimal;
        dureeMois: number;
        fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
        fonctionnalites: string;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }, "fonctionnalites"> & {
        fonctionnalites: string[];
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
        prixAbonnement: import("@prisma/client/runtime/library").Decimal;
        dureeMois: number;
        fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
        fonctionnalites: string[];
    }[]>;
    creer(dto: CreerFormuleDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<Omit<{
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixAbonnement: import("@prisma/client/runtime/library").Decimal;
        dureeMois: number;
        fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
        fonctionnalites: string;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }, "fonctionnalites"> & {
        fonctionnalites: string[];
    }>>;
    modifier(id: number, dto: ModifierFormuleDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<Omit<{
        creeLe: Date;
        id: number;
        code: string;
        actif: boolean;
        prixAbonnement: import("@prisma/client/runtime/library").Decimal;
        dureeMois: number;
        fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
        fonctionnalites: string;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
        libelle: string;
    }, "fonctionnalites"> & {
        fonctionnalites: string[];
    }>>;
}
export declare class FormulesModule {
}
export {};
