import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class ModifierMonPressingDto {
    nom?: string;
    raisonSociale?: string;
    telephone?: string;
    email?: string;
    adresse?: string;
    delaiNormalHeures?: number;
    delaiExpressHeures?: number;
    retraitPartielAutorise?: boolean;
    enteteTicket?: string;
    piedTicket?: string;
    conditionsTicket?: string;
}
export declare class MonPressingController {
    private prisma;
    private audit;
    constructor(prisma: PrismaService, audit: AuditService);
    lire(u: UtilisateurConnecte): Promise<{
        formule: {
            code: string;
            libelle: string;
            prixAbonnement: import("@prisma/client/runtime/library").Decimal;
            dureeMois: number;
            fonctionnalites: string[];
            maxAgences: number;
            maxUtilisateurs: number;
            maxCommandesParMois: number;
        };
        dernierAbonnement: {
            formule: {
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
        };
        utilisation: {
            agences: number;
            utilisateurs: number;
            commandesDuMois: number;
        };
        abonnementsActifs: boolean;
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
    modifier(dto: ModifierMonPressingDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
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
}
export declare class MonPressingModule {
}
