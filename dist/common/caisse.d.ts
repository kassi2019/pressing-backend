import { Prisma } from '@prisma/client';
export declare const arrondir: (n: number) => number;
export declare const formatMontant: (n: number) => string;
export declare function sessionOuverte(tx: Prisma.TransactionClient, pressingId: number, agenceId: number, utilisateurId: number): Promise<number>;
export interface Mouvement {
    pressingId: number;
    commandeId: number;
    utilisateurId: number;
    type: 'PAIEMENT' | 'REMBOURSEMENT';
    montant: number;
    moyen: string;
    reference?: string | null;
    montantRecu?: number | null;
    motif?: string | null;
}
export declare function enregistrerMouvement(tx: Prisma.TransactionClient, m: Mouvement): Promise<{
    pressingId: number;
    id: number;
    statut: string;
    motif: string | null;
    motifAnnulation: string | null;
    commandeId: number;
    sessionCaisseId: number | null;
    type: string;
    montant: Prisma.Decimal;
    moyen: string;
    reference: string | null;
    montantRecu: Prisma.Decimal | null;
    autoriseParId: number | null;
    recuParId: number;
    payeLe: Date;
    annuleLe: Date | null;
}>;
export declare function totauxSession(fondDeCaisse: number, mouvements: {
    type: string;
    moyen: string;
    montant: Prisma.Decimal | number;
    statut: string;
}[]): {
    parMoyen: Record<string, {
        encaisse: number;
        rembourse: number;
        net: number;
        nombre: number;
    }>;
    totalEncaisse: number;
    totalRembourse: number;
    totalNet: number;
    especesAttendues: number;
};
