/**
 * =============================================================================
 * JOURNAL D'AUDIT (table journal_audit)
 * =============================================================================
 * Trace les opérations sensibles (cahier §13) : connexion, changement de
 * statut, paiement, remboursement, remise, paramétrage...
 *
 * Exemple :
 *     await this.audit.enregistrer({
 *       pressingId: utilisateur.pressingId,
 *       utilisateurId: utilisateur.id,
 *       action: 'CREATION', entite: 'Agence', entiteId: agence.id,
 *       details: { code: agence.code },
 *     });
 *
 * Un échec d'écriture du journal ne bloque jamais l'opération principale :
 * l'erreur est seulement affichée dans la console du serveur.
 * =============================================================================
 */
import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface EntreeAudit {
  pressingId?: number | null;
  utilisateurId?: number | null;
  /** Ex. CONNEXION, ECHEC_CONNEXION, CREATION, MODIFICATION, SUSPENSION... */
  action: string;
  /** Ex. Utilisateur, Agence, Pressing, Commande... */
  entite: string;
  entiteId?: string | number | null;
  /** Données complémentaires (converties en JSON) */
  details?: unknown;
  adresseIp?: string | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger('Audit');

  constructor(private prisma: PrismaService) {}

  async enregistrer(entree: EntreeAudit): Promise<void> {
    try {
      await this.prisma.journalAudit.create({
        data: {
          pressingId: entree.pressingId ?? null,
          utilisateurId: entree.utilisateurId ?? null,
          action: entree.action,
          entite: entree.entite,
          entiteId: entree.entiteId == null ? null : String(entree.entiteId),
          details: entree.details === undefined ? null : JSON.stringify(entree.details),
          adresseIp: entree.adresseIp ?? null,
        },
      });
    } catch (erreur) {
      this.logger.error(`Écriture du journal impossible : ${(erreur as Error).message}`);
    }
  }
}

@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
