import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
export declare function cleIdempotenceValide(cle?: string): string;
export declare function executerUneFois(prisma: PrismaService, pressingId: number, cleBrute: string | undefined, portee: string, action: (tx: Prisma.TransactionClient) => Promise<number>): Promise<{
    id: number;
    deja: boolean;
}>;
