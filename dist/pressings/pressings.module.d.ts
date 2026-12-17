import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
declare class AgenceInitialeDto {
    code: string;
    nom: string;
    adresse?: string;
    telephone?: string;
}
declare class GerantInitialDto {
    nom: string;
    prenoms?: string;
    telephone?: string;
    email?: string;
    motDePasse: string;
}
declare class InfosPressingDto {
    nom?: string;
    raisonSociale?: string;
    telephone?: string;
    email?: string;
    adresse?: string;
    modeCircuit?: string;
    typeImprimante?: string;
}
export declare class CreerPressingDto extends InfosPressingDto {
    code: string;
    nom: string;
    formuleId?: number;
    finAbonnementLe?: string;
    fraisAcquisition?: number;
    finEssaiLe?: string;
    agence: AgenceInitialeDto;
    gerant: GerantInitialDto;
}
export declare class MotifDto {
    motif: string;
}
export declare class ProlongerEssaiDto {
    finEssaiLe: string;
}
export declare class NouvelAbonnementDto {
    formuleId: number;
    fraisAcquisition?: number;
    debutLe: string;
    finLe?: string;
    notes?: string;
}
export declare class PressingsService {
    private prisma;
    private audit;
    constructor(prisma: PrismaService, audit: AuditService);
    lister(): Promise<{
        nombres: {
            commandesDuMois: number;
            agences: number;
            utilisateurs: number;
            commandes: number;
        };
        abonnement: Omit<{
            formule: {
                code: string;
                libelle: string;
            };
        } & {
            pressingId: number;
            creeLe: Date;
            id: number;
            statut: string;
            formuleId: number;
            debutLe: Date;
            finLe: Date | null;
            notes: string | null;
            prixAbonnement: import("@prisma/client/runtime/library").Decimal;
            dureeMois: number;
            fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
            fonctionnalites: string;
            maxAgences: number | null;
            maxUtilisateurs: number | null;
            maxCommandesParMois: number | null;
        }, "fonctionnalites"> & {
            fonctionnalites: string[];
        };
        abonnementValide: boolean;
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }[]>;
    creer(admin: UtilisateurConnecte, dto: CreerPressingDto): Promise<{
        pressing: {
            creeLe: Date;
            id: number;
            code: string;
            nom: string;
            raisonSociale: string | null;
            telephone: string | null;
            email: string | null;
            adresse: string | null;
            logoUrl: string | null;
            statut: string;
            devise: string;
            fuseauHoraire: string;
            delaiNormalHeures: number;
            delaiExpressHeures: number;
            retraitPartielAutorise: boolean;
            modeCircuit: string;
            typeImprimante: string;
            finEssaiLe: Date | null;
            enteteTicket: string | null;
            piedTicket: string | null;
            conditionsTicket: string | null;
            dernierMatricule: number;
            modifieLe: Date;
        };
        agence: {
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
        };
        gerant: {
            id: number;
            matricule: string;
        };
    }>;
    modifier(admin: UtilisateurConnecte, id: number, dto: InfosPressingDto): Promise<{
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }>;
    changerStatut(admin: UtilisateurConnecte, id: number, statut: string, motif?: string): Promise<{
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }>;
    prolongerEssai(admin: UtilisateurConnecte, id: number, dto: ProlongerEssaiDto): Promise<{
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }>;
    terminerEssai(admin: UtilisateurConnecte, id: number): Promise<{
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }>;
    ajouterAbonnement(admin: UtilisateurConnecte, id: number, dto: NouvelAbonnementDto): Promise<Omit<{
        formule: {
            code: string;
            libelle: string;
        };
    } & {
        pressingId: number;
        creeLe: Date;
        id: number;
        statut: string;
        formuleId: number;
        debutLe: Date;
        finLe: Date | null;
        notes: string | null;
        prixAbonnement: import("@prisma/client/runtime/library").Decimal;
        dureeMois: number;
        fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
        fonctionnalites: string;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
    }, "fonctionnalites"> & {
        fonctionnalites: string[];
    }>;
    private trouver;
}
export declare class PressingsController {
    private service;
    private prisma;
    constructor(service: PressingsService, prisma: PrismaService);
    lister(): Promise<{
        nombres: {
            commandesDuMois: number;
            agences: number;
            utilisateurs: number;
            commandes: number;
        };
        abonnement: Omit<{
            formule: {
                code: string;
                libelle: string;
            };
        } & {
            pressingId: number;
            creeLe: Date;
            id: number;
            statut: string;
            formuleId: number;
            debutLe: Date;
            finLe: Date | null;
            notes: string | null;
            prixAbonnement: import("@prisma/client/runtime/library").Decimal;
            dureeMois: number;
            fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
            fonctionnalites: string;
            maxAgences: number | null;
            maxUtilisateurs: number | null;
            maxCommandesParMois: number | null;
        }, "fonctionnalites"> & {
            fonctionnalites: string[];
        };
        abonnementValide: boolean;
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }[]>;
    creer(dto: CreerPressingDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressing: {
            creeLe: Date;
            id: number;
            code: string;
            nom: string;
            raisonSociale: string | null;
            telephone: string | null;
            email: string | null;
            adresse: string | null;
            logoUrl: string | null;
            statut: string;
            devise: string;
            fuseauHoraire: string;
            delaiNormalHeures: number;
            delaiExpressHeures: number;
            retraitPartielAutorise: boolean;
            modeCircuit: string;
            typeImprimante: string;
            finEssaiLe: Date | null;
            enteteTicket: string | null;
            piedTicket: string | null;
            conditionsTicket: string | null;
            dernierMatricule: number;
            modifieLe: Date;
        };
        agence: {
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
        };
        gerant: {
            id: number;
            matricule: string;
        };
    }>>;
    modifier(id: number, dto: InfosPressingDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }>>;
    suspendre(id: number, dto: MotifDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }>>;
    reactiver(id: number, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }>>;
    prolongerEssai(id: number, dto: ProlongerEssaiDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }>>;
    terminerEssai(id: number, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        code: string;
        nom: string;
        raisonSociale: string | null;
        telephone: string | null;
        email: string | null;
        adresse: string | null;
        logoUrl: string | null;
        statut: string;
        devise: string;
        fuseauHoraire: string;
        delaiNormalHeures: number;
        delaiExpressHeures: number;
        retraitPartielAutorise: boolean;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
        enteteTicket: string | null;
        piedTicket: string | null;
        conditionsTicket: string | null;
        dernierMatricule: number;
        modifieLe: Date;
    }>>;
    abonnement(id: number, dto: NouvelAbonnementDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<Omit<{
        formule: {
            code: string;
            libelle: string;
        };
    } & {
        pressingId: number;
        creeLe: Date;
        id: number;
        statut: string;
        formuleId: number;
        debutLe: Date;
        finLe: Date | null;
        notes: string | null;
        prixAbonnement: import("@prisma/client/runtime/library").Decimal;
        dureeMois: number;
        fraisAcquisition: import("@prisma/client/runtime/library").Decimal;
        fonctionnalites: string;
        maxAgences: number | null;
        maxUtilisateurs: number | null;
        maxCommandesParMois: number | null;
    }, "fonctionnalites"> & {
        fonctionnalites: string[];
    }>>;
}
export declare class PressingsModule {
}
export {};
