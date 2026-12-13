import { PrismaService } from '../prisma/prisma.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class TableauDeBordController {
    private prisma;
    constructor(prisma: PrismaService);
    indicateurs(u: UtilisateurConnecte, agenceId?: number): Promise<{
        cartes: {
            commandesDuJour: number;
            vetementsEnProduction: number;
            commandesPretes: number;
            commandesEnRetard: number;
            commandesEnAttente: number;
            totalEncaisse: number;
        };
        encaissementsParMoyen: Record<string, number>;
        ventes7Jours: {
            date: string;
            montant: number;
            nombre: number;
        }[];
        commandesUrgentes: {
            agence: {
                nom: string;
            };
            client: {
                nomComplet: string;
            };
            id: number;
            statut: string;
            numero: string;
            retraitPrevuLe: Date;
            priorite: string;
            solde: import("@prisma/client/runtime/library").Decimal;
        }[];
        vetementsBloques: {
            commande: {
                id: number;
                numero: string;
            };
            id: number;
            code: string;
            modifieLe: Date;
            libelle: string;
            motifBlocage: string;
        }[];
    }>;
    private ventes7Jours;
}
export declare class TableauDeBordModule {
}
