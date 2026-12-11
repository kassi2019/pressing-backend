import { Prisma } from '@prisma/client';
export declare const STATUTS_FINAUX: string[];
export declare function etapesDuCircuit(circuit: string | null): string[];
export declare function etapeSuivante(circuit: string | null, statut: string): string | null;
export interface ChangementDemande {
    nouveauStatut: string;
    commentaire?: string;
}
export declare function verifierChangement(vetement: {
    statut: string;
    circuit: string | null;
}, demande: ChangementDemande): {
    retourArriere: boolean;
};
export declare function recalculerStatutCommande(tx: Prisma.TransactionClient, commandeId: number): Promise<string>;
