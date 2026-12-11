import { Prisma } from '@prisma/client';
type Transaction = Prisma.TransactionClient;
export declare function prochainMatricule(tx: Transaction, pressingId: number): Promise<string>;
export declare function prochainMatriculeAdmin(tx: Transaction): Promise<string>;
export declare const normaliserMatricule: (saisie: string) => string;
export {};
