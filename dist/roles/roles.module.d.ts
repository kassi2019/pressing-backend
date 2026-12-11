import { PrismaService } from '../prisma/prisma.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class RolesController {
    private prisma;
    constructor(prisma: PrismaService);
    lister(u: UtilisateurConnecte): Promise<{
        permissions: string[];
        pressingId: number | null;
        creeLe: Date;
        id: number;
        code: string;
        libelle: string;
        description: string | null;
        estSysteme: boolean;
    }[]>;
    catalogue(): import(".prisma/client").Prisma.PrismaPromise<{
        id: number;
        code: string;
        libelle: string;
        module: string;
    }[]>;
}
export declare class RolesModule {
}
