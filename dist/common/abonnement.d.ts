import { Prisma } from '@prisma/client';
type Client = Prisma.TransactionClient;
export declare const abonnementsActifs: () => boolean;
export declare function conditionsFormule(formule: {
    prixAbonnement: Prisma.Decimal | number;
    dureeMois: number;
    fonctionnalites: string;
    maxAgences: number | null;
    maxUtilisateurs: number | null;
    maxCommandesParMois: number | null;
}): {
    prixAbonnement: number | Prisma.Decimal;
    dureeMois: number;
    fonctionnalites: string;
    maxAgences: number;
    maxUtilisateurs: number;
    maxCommandesParMois: number;
};
export declare function abonnementEnCours(prisma: Client, pressingId: number): Promise<{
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
    prixAbonnement: Prisma.Decimal;
    dureeMois: number;
    fraisAcquisition: Prisma.Decimal;
    fonctionnalites: string;
    maxAgences: number | null;
    maxUtilisateurs: number | null;
    maxCommandesParMois: number | null;
}>;
export declare function verifierLimiteAgences(prisma: Client, pressingId: number): Promise<void>;
export declare function verifierLimiteUtilisateurs(prisma: Client, pressingId: number): Promise<void>;
export declare function debutDuMois(date?: Date): Date;
export declare function verifierLimiteCommandes(prisma: Client, pressingId: number): Promise<void>;
export {};
