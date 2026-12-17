import { PrismaService } from '../prisma/prisma.service';
export interface UtilisateurConnecte {
    id: number;
    matricule: string;
    nom: string;
    prenoms: string | null;
    email: string | null;
    telephone: string | null;
    estAdminPlateforme: boolean;
    doitChangerMdp: boolean;
    actif: boolean;
    pressingId: number | null;
    pressing: {
        id: number;
        code: string;
        nom: string;
        statut: string;
        logoUrl: string | null;
        modeCircuit: string;
        typeImprimante: string;
        finEssaiLe: Date | null;
    } | null;
    roles: {
        code: string;
        libelle: string;
    }[];
    permissions: string[];
    menus: string[] | null;
    aPhoto: boolean;
    photoVersion: number | null;
    agences: {
        id: number;
        code: string;
        nom: string;
    }[];
    agenceIds: number[];
    abonnementsActifs: boolean;
    fonctionnalites: string[] | null;
}
export declare function chargerUtilisateurConnecte(prisma: PrismaService, utilisateurId: number): Promise<UtilisateurConnecte | null>;
export declare function exigerPressing(utilisateur: UtilisateurConnecte): number;
export declare function verifierAccesAgence(utilisateur: UtilisateurConnecte, agenceId: number): void;
