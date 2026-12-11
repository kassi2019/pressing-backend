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
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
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
    }, "utilisateursRoles" | "utilisateursAgences"> & {
        roles: unknown[];
        agences: unknown[];
    })[]>;
    creer(u: UtilisateurConnecte, dto: CreerUtilisateurDto): Promise<Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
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
    }, "utilisateursRoles" | "utilisateursAgences"> & {
        roles: unknown[];
        agences: unknown[];
    }>;
    modifier(u: UtilisateurConnecte, id: number, dto: ModifierUtilisateurDto): Promise<Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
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
    }, "utilisateursRoles" | "utilisateursAgences"> & {
        roles: unknown[];
        agences: unknown[];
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
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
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
    }, "utilisateursRoles" | "utilisateursAgences"> & {
        roles: unknown[];
        agences: unknown[];
    })[]>;
    creer(dto: CreerUtilisateurDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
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
    }, "utilisateursRoles" | "utilisateursAgences"> & {
        roles: unknown[];
        agences: unknown[];
    }>>;
    modifier(id: number, dto: ModifierUtilisateurDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<Omit<{
        creeLe: Date;
        id: number;
        nom: string;
        telephone: string;
        email: string;
        matricule: string;
        prenoms: string;
        doitChangerMdp: boolean;
        actif: boolean;
        remiseMaxPct: import("@prisma/client/runtime/library").Decimal;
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
    }, "utilisateursRoles" | "utilisateursAgences"> & {
        roles: unknown[];
        agences: unknown[];
    }>>;
    reinitialiser(id: number, dto: ReinitialiserMdpDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<any>>;
}
export declare class UtilisateursModule {
}
export {};
