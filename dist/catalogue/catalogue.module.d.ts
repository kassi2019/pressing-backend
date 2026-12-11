import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class CreerTypeDto {
    nom: string;
    categorie?: string;
    ordre?: number;
}
declare const ModifierTypeDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreerTypeDto>>;
export declare class ModifierTypeDto extends ModifierTypeDto_base {
    actif?: boolean;
}
export declare class CreerPrestationDto {
    nom: string;
    description?: string;
    dureeDefautHeures?: number;
    etapes?: string[];
}
declare const ModifierPrestationDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreerPrestationDto>>;
export declare class ModifierPrestationDto extends ModifierPrestationDto_base {
    actif?: boolean;
}
export declare class FixerTarifDto {
    typeVetementId: number;
    prestationId: number;
    variante?: string;
    prix: number | null;
}
export declare class CreerSupplementDto {
    nom: string;
    type: string;
    valeur: number;
}
declare const ModifierSupplementDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreerSupplementDto>>;
export declare class ModifierSupplementDto extends ModifierSupplementDto_base {
    actif?: boolean;
}
export declare class CatalogueService {
    private prisma;
    private audit;
    constructor(prisma: PrismaService, audit: AuditService);
    lire(u: UtilisateurConnecte, tous: boolean): Promise<{
        delais: {
            normalHeures: number;
            expressHeures: number;
        };
        devise: string;
        types: {
            pressingId: number;
            creeLe: Date;
            id: number;
            nom: string;
            actif: boolean;
            categorie: string | null;
            ordre: number;
        }[];
        prestations: {
            etapes: string[];
            pressingId: number;
            creeLe: Date;
            id: number;
            nom: string;
            actif: boolean;
            description: string | null;
            circuit: string | null;
            dureeDefautHeures: number;
        }[];
        tarifs: {
            pressingId: number;
            id: number;
            typeVetementId: number;
            prestationId: number;
            variante: string | null;
            prix: import("@prisma/client/runtime/library").Decimal;
            valideDu: Date;
            valideJusquAu: Date | null;
        }[];
        supplements: {
            pressingId: number;
            creeLe: Date;
            id: number;
            nom: string;
            actif: boolean;
            type: string;
            valeur: import("@prisma/client/runtime/library").Decimal;
        }[];
    }>;
    creerType(u: UtilisateurConnecte, dto: CreerTypeDto): Promise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        categorie: string | null;
        ordre: number;
    }>;
    modifierType(u: UtilisateurConnecte, id: number, dto: ModifierTypeDto): Promise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        categorie: string | null;
        ordre: number;
    }>;
    creerPrestation(u: UtilisateurConnecte, dto: CreerPrestationDto): Promise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        description: string | null;
        circuit: string | null;
        dureeDefautHeures: number;
    }>;
    modifierPrestation(u: UtilisateurConnecte, id: number, dto: ModifierPrestationDto): Promise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        description: string | null;
        circuit: string | null;
        dureeDefautHeures: number;
    }>;
    private circuit;
    fixerTarif(u: UtilisateurConnecte, dto: FixerTarifDto): Promise<{
        pressingId: number;
        id: number;
        typeVetementId: number;
        prestationId: number;
        variante: string | null;
        prix: import("@prisma/client/runtime/library").Decimal;
        valideDu: Date;
        valideJusquAu: Date | null;
    }>;
    historiqueTarifs(u: UtilisateurConnecte, typeVetementId?: number, prestationId?: number): Promise<({
        typeVetement: {
            nom: string;
        };
        prestation: {
            nom: string;
        };
    } & {
        pressingId: number;
        id: number;
        typeVetementId: number;
        prestationId: number;
        variante: string | null;
        prix: import("@prisma/client/runtime/library").Decimal;
        valideDu: Date;
        valideJusquAu: Date | null;
    })[]>;
    creerSupplement(u: UtilisateurConnecte, dto: CreerSupplementDto): Promise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        type: string;
        valeur: import("@prisma/client/runtime/library").Decimal;
    }>;
    modifierSupplement(u: UtilisateurConnecte, id: number, dto: ModifierSupplementDto): Promise<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        type: string;
        valeur: import("@prisma/client/runtime/library").Decimal;
    }>;
    private verifierPourcentage;
    private existe;
    private journal;
}
export declare class CatalogueController {
    private service;
    constructor(service: CatalogueService);
    lire(u: UtilisateurConnecte, tous?: string): Promise<{
        delais: {
            normalHeures: number;
            expressHeures: number;
        };
        devise: string;
        types: {
            pressingId: number;
            creeLe: Date;
            id: number;
            nom: string;
            actif: boolean;
            categorie: string | null;
            ordre: number;
        }[];
        prestations: {
            etapes: string[];
            pressingId: number;
            creeLe: Date;
            id: number;
            nom: string;
            actif: boolean;
            description: string | null;
            circuit: string | null;
            dureeDefautHeures: number;
        }[];
        tarifs: {
            pressingId: number;
            id: number;
            typeVetementId: number;
            prestationId: number;
            variante: string | null;
            prix: import("@prisma/client/runtime/library").Decimal;
            valideDu: Date;
            valideJusquAu: Date | null;
        }[];
        supplements: {
            pressingId: number;
            creeLe: Date;
            id: number;
            nom: string;
            actif: boolean;
            type: string;
            valeur: import("@prisma/client/runtime/library").Decimal;
        }[];
    }>;
    creerType(dto: CreerTypeDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        categorie: string | null;
        ordre: number;
    }>>;
    modifierType(id: number, dto: ModifierTypeDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        categorie: string | null;
        ordre: number;
    }>>;
    creerPrestation(dto: CreerPrestationDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        description: string | null;
        circuit: string | null;
        dureeDefautHeures: number;
    }>>;
    modifierPrestation(id: number, dto: ModifierPrestationDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        description: string | null;
        circuit: string | null;
        dureeDefautHeures: number;
    }>>;
    fixerTarif(dto: FixerTarifDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        id: number;
        typeVetementId: number;
        prestationId: number;
        variante: string | null;
        prix: import("@prisma/client/runtime/library").Decimal;
        valideDu: Date;
        valideJusquAu: Date | null;
    }>>;
    historique(u: UtilisateurConnecte, typeVetementId?: number, prestationId?: number): Promise<({
        typeVetement: {
            nom: string;
        };
        prestation: {
            nom: string;
        };
    } & {
        pressingId: number;
        id: number;
        typeVetementId: number;
        prestationId: number;
        variante: string | null;
        prix: import("@prisma/client/runtime/library").Decimal;
        valideDu: Date;
        valideJusquAu: Date | null;
    })[]>;
    creerSupplement(dto: CreerSupplementDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        type: string;
        valeur: import("@prisma/client/runtime/library").Decimal;
    }>>;
    modifierSupplement(id: number, dto: ModifierSupplementDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        creeLe: Date;
        id: number;
        nom: string;
        actif: boolean;
        type: string;
        valeur: import("@prisma/client/runtime/library").Decimal;
    }>>;
}
export declare class CatalogueModule {
}
export {};
