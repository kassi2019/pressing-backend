import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class CreerAgenceDto {
    code: string;
    nom: string;
    adresse?: string;
    telephone?: string;
    horaires?: string;
}
declare const ModifierAgenceDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreerAgenceDto>>;
export declare class ModifierAgenceDto extends ModifierAgenceDto_base {
    actif?: boolean;
}
export declare class AgencesService {
    private prisma;
    private audit;
    constructor(prisma: PrismaService, audit: AuditService);
    lister(u: UtilisateurConnecte): import(".prisma/client").Prisma.PrismaPromise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        telephone: string | null;
        adresse: string | null;
        modifieLe: Date;
        actif: boolean;
        horaires: string | null;
        demiFeuilleDisponible: boolean;
    }[]>;
    creer(u: UtilisateurConnecte, dto: CreerAgenceDto): Promise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        telephone: string | null;
        adresse: string | null;
        modifieLe: Date;
        actif: boolean;
        horaires: string | null;
        demiFeuilleDisponible: boolean;
    }>;
    modifier(u: UtilisateurConnecte, id: number, dto: ModifierAgenceDto): Promise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        telephone: string | null;
        adresse: string | null;
        modifieLe: Date;
        actif: boolean;
        horaires: string | null;
        demiFeuilleDisponible: boolean;
    }>;
}
export declare class AgencesController {
    private service;
    constructor(service: AgencesService);
    lister(u: UtilisateurConnecte): import(".prisma/client").Prisma.PrismaPromise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        telephone: string | null;
        adresse: string | null;
        modifieLe: Date;
        actif: boolean;
        horaires: string | null;
        demiFeuilleDisponible: boolean;
    }[]>;
    creer(dto: CreerAgenceDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        telephone: string | null;
        adresse: string | null;
        modifieLe: Date;
        actif: boolean;
        horaires: string | null;
        demiFeuilleDisponible: boolean;
    }>>;
    modifier(id: number, dto: ModifierAgenceDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        telephone: string | null;
        adresse: string | null;
        modifieLe: Date;
        actif: boolean;
        horaires: string | null;
        demiFeuilleDisponible: boolean;
    }>>;
}
export declare class AgencesModule {
}
export {};
