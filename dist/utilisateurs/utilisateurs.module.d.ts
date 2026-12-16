import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
declare class ChampsUtilisateurDto {
    nom?: string;
    prenoms?: string;
    telephone?: string;
    email?: string;
    remiseMaxPct?: number;
    roleIds?: number[];
    agenceIds?: number[];
    menus?: string[] | null;
}
export declare class CreerUtilisateurDto extends ChampsUtilisateurDto {
    nom: string;
    roleIds: number[];
    motDePasse: string;
}
export declare class ModifierUtilisateurDto extends ChampsUtilisateurDto {
    actif?: boolean;
}
export declare class ReinitialiserMdpDto {
    motDePasse: string;
}
export declare class UtilisateursService {
    private prisma;
    private audit;
    constructor(prisma: PrismaService, audit: AuditService);
    lister(u: UtilisateurConnecte): Promise<(Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        modifieLe: Date;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
        photoCle: string;
        bloqueJusquA: Date;
        derniereConnexion: Date;
        utilisateursRoles: {
            role: {
                id: number;
                code: string;
                libelle: string;
            };
        }[];
        utilisateursAgences: {
            agence: {
                id: number;
                code: string;
                nom: string;
            };
        }[];
        utilisateursMenus: {
            menuCode: string;
        }[];
    }, "modifieLe" | "photoCle" | "utilisateursRoles" | "utilisateursAgences" | "utilisateursMenus"> & {
        roles: unknown[];
        agences: unknown[];
        menus: string[];
        aPhoto: boolean;
        photoVersion: number;
    })[]>;
    creer(u: UtilisateurConnecte, dto: CreerUtilisateurDto): Promise<Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        modifieLe: Date;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
        photoCle: string;
        bloqueJusquA: Date;
        derniereConnexion: Date;
        utilisateursRoles: {
            role: {
                id: number;
                code: string;
                libelle: string;
            };
        }[];
        utilisateursAgences: {
            agence: {
                id: number;
                code: string;
                nom: string;
            };
        }[];
        utilisateursMenus: {
            menuCode: string;
        }[];
    }, "modifieLe" | "photoCle" | "utilisateursRoles" | "utilisateursAgences" | "utilisateursMenus"> & {
        roles: unknown[];
        agences: unknown[];
        menus: string[];
        aPhoto: boolean;
        photoVersion: number;
    }>;
    modifier(u: UtilisateurConnecte, id: number, dto: ModifierUtilisateurDto): Promise<Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        modifieLe: Date;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
        photoCle: string;
        bloqueJusquA: Date;
        derniereConnexion: Date;
        utilisateursRoles: {
            role: {
                id: number;
                code: string;
                libelle: string;
            };
        }[];
        utilisateursAgences: {
            agence: {
                id: number;
                code: string;
                nom: string;
            };
        }[];
        utilisateursMenus: {
            menuCode: string;
        }[];
    }, "modifieLe" | "photoCle" | "utilisateursRoles" | "utilisateursAgences" | "utilisateursMenus"> & {
        roles: unknown[];
        agences: unknown[];
        menus: string[];
        aPhoto: boolean;
        photoVersion: number;
    }>;
    reinitialiserMotDePasse(u: UtilisateurConnecte, id: number, motDePasse: string): Promise<void>;
    private verifierRolesEtAgences;
}
export declare class UtilisateursController {
    private service;
    constructor(service: UtilisateursService);
    lister(u: UtilisateurConnecte): Promise<(Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        modifieLe: Date;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
        photoCle: string;
        bloqueJusquA: Date;
        derniereConnexion: Date;
        utilisateursRoles: {
            role: {
                id: number;
                code: string;
                libelle: string;
            };
        }[];
        utilisateursAgences: {
            agence: {
                id: number;
                code: string;
                nom: string;
            };
        }[];
        utilisateursMenus: {
            menuCode: string;
        }[];
    }, "modifieLe" | "photoCle" | "utilisateursRoles" | "utilisateursAgences" | "utilisateursMenus"> & {
        roles: unknown[];
        agences: unknown[];
        menus: string[];
        aPhoto: boolean;
        photoVersion: number;
    })[]>;
    creer(dto: CreerUtilisateurDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        modifieLe: Date;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
        photoCle: string;
        bloqueJusquA: Date;
        derniereConnexion: Date;
        utilisateursRoles: {
            role: {
                id: number;
                code: string;
                libelle: string;
            };
        }[];
        utilisateursAgences: {
            agence: {
                id: number;
                code: string;
                nom: string;
            };
        }[];
        utilisateursMenus: {
            menuCode: string;
        }[];
    }, "modifieLe" | "photoCle" | "utilisateursRoles" | "utilisateursAgences" | "utilisateursMenus"> & {
        roles: unknown[];
        agences: unknown[];
        menus: string[];
        aPhoto: boolean;
        photoVersion: number;
    }>>;
    modifier(id: number, dto: ModifierUtilisateurDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        modifieLe: Date;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
        photoCle: string;
        bloqueJusquA: Date;
        derniereConnexion: Date;
        utilisateursRoles: {
            role: {
                id: number;
                code: string;
                libelle: string;
            };
        }[];
        utilisateursAgences: {
            agence: {
                id: number;
                code: string;
                nom: string;
            };
        }[];
        utilisateursMenus: {
            menuCode: string;
        }[];
    }, "modifieLe" | "photoCle" | "utilisateursRoles" | "utilisateursAgences" | "utilisateursMenus"> & {
        roles: unknown[];
        agences: unknown[];
        menus: string[];
        aPhoto: boolean;
        photoVersion: number;
    }>>;
    reinitialiser(id: number, dto: ReinitialiserMdpDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<any>>;
}
export declare class UtilisateursModule {
}
export {};
