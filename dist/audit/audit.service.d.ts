import { PrismaService } from '../prisma/prisma.service';
export interface EntreeAudit {
    pressingId?: number | null;
    utilisateurId?: number | null;
    action: string;
    entite: string;
    entiteId?: string | number | null;
    details?: unknown;
    adresseIp?: string | null;
}
export declare class AuditService {
    private prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    enregistrer(entree: EntreeAudit): Promise<void>;
}
export declare class AuditModule {
}
