/**
 * =============================================================================
 * RETRAIT / REMISE AU CLIENT (cahier §4.4, écran E09, test T12)
 * =============================================================================
 *   POST /commandes/:id/retrait   confirmer la remise des vêtements choisis
 *
 * En une seule transaction :
 *   1. encaissement éventuel du solde (permission caisse.encaisser) ;
 *   2. contrôle du solde : s'il reste un montant dû, la remise exige une
 *      autorisation exceptionnelle (permission retraits.credit + motif, RG-008) ;
 *   3. circuit COMPLET : seuls des vêtements PRÊTS peuvent être remis ;
 *      circuit SIMPLE : tout vêtement non remis et non annulé (pas d'atelier).
 *      Une remise partielle
 *      n'est possible que si le pressing l'autorise (RG-010) — les autres
 *      vêtements restent disponibles ;
 *   4. chaque vêtement passe « Remis au client » avec l'utilisateur, la date et
 *      le retrait (RG-009) ; le statut de la commande est recalculé.
 * L'en-tête Idempotency-Key évite une double remise / un double encaissement.
 * =============================================================================
 */
import {
  BadRequestException, Body, ConflictException, Controller, ForbiddenException, Headers, Injectable, Module, NotFoundException, Param,
  ParseIntPipe, Post,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsOptional, IsPositive, IsString, MaxLength, ValidateNested,
} from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { MODE_CIRCUIT, STATUT_COMMANDE, STATUT_VETEMENT, TYPE_PAIEMENT } from '../common/constantes';
import { arrondir, enregistrerMouvement, formatMontant } from '../common/caisse';
import { executerUneFois } from '../common/idempotence';
import { recalculerStatutCommande } from '../common/production';
import { avecMessage } from '../common/reponse';
import { AutoriseSiSuspendu, Permissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte, verifierAccesAgence } from '../auth/utilisateur-connecte';
import { CommandesModule } from '../commandes/commandes.module';
import { CommandesService } from '../commandes/commandes.service';
import { EncaisserDto } from '../caisse/caisse.dto';

export class ConfirmerRetraitDto {
  @IsArray() @ArrayMinSize(1, { message: 'Choisissez au moins un vêtement à remettre' }) @ArrayMaxSize(500)
  @IsInt({ each: true }) @IsPositive({ each: true })
  vetementIds!: number[];

  /** Personne qui récupère, si différente du client */
  @IsOptional() @IsString() @MaxLength(160) retireePar?: string;

  /** Paiement du solde au comptoir */
  @IsOptional() @ValidateNested() @Type(() => EncaisserDto) paiement?: EncaisserDto;

  /** Remise sans solde réglé : motif de l'autorisation exceptionnelle */
  @IsOptional() @IsString() @MaxLength(300) motifCredit?: string;
}

@Injectable()
export class RetraitsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private commandes: CommandesService,
  ) {}

  async confirmer(u: UtilisateurConnecte, commandeId: number, dto: ConfirmerRetraitDto, cle?: string) {
    const pressingId = exigerPressing(u);
    const c = await this.prisma.commande.findFirst({
      where: { id: commandeId, pressingId },
      include: {
        client: { select: { nomComplet: true } },
        pressing: { select: { retraitPartielAutorise: true, modeCircuit: true } },
        vetements: { select: { id: true, code: true, statut: true } },
      },
    });
    if (!c) throw new NotFoundException('Commande introuvable');
    verifierAccesAgence(u, c.agenceId);
    if (c.statut === STATUT_COMMANDE.CANCELLED) throw new BadRequestException('Commande annulée : aucun retrait possible');

    // --- Vêtements choisis ---
    const ids = [...new Set(dto.vetementIds)];
    const choisis = c.vetements.filter((v) => ids.includes(v.id));
    if (choisis.length !== ids.length) throw new BadRequestException('Un vêtement choisi n’appartient pas à cette commande');
    const dejaRemis = choisis.filter((v) => v.statut === STATUT_VETEMENT.DELIVERED);
    if (dejaRemis.length) throw new BadRequestException(`Déjà remis : ${dejaRemis.map((v) => v.code).join(', ')}`);
    // Circuit simple : pas d'atelier, tout vêtement en cours peut être remis
    const circuitSimple = c.pressing.modeCircuit === MODE_CIRCUIT.SIMPLE;
    const statutsRemettables: string[] = circuitSimple
      ? Object.values(STATUT_VETEMENT).filter((s) => s !== STATUT_VETEMENT.DELIVERED && s !== STATUT_VETEMENT.CANCELLED)
      : [STATUT_VETEMENT.READY];
    const pasPrets = choisis.filter((v) => !statutsRemettables.includes(v.statut));
    if (pasPrets.length) {
      throw new BadRequestException(`Seuls les vêtements prêts peuvent être remis. Pas encore prêts : ${pasPrets.map((v) => v.code).join(', ')}`);
    }
    const restants = c.vetements.filter(
      (v) => !ids.includes(v.id) && v.statut !== STATUT_VETEMENT.DELIVERED && v.statut !== STATUT_VETEMENT.CANCELLED,
    );
    if (restants.length && !c.pressing.retraitPartielAutorise) {
      throw new BadRequestException('Le retrait partiel est désactivé pour ce pressing : tous les vêtements doivent être remis ensemble.');
    }

    // --- Solde ---
    const paiement = dto.paiement && dto.paiement.montant > 0 ? dto.paiement : null;
    if (paiement && !u.permissions.includes(PERMISSIONS.CAISSE_ENCAISSER.code)) {
      throw new ForbiddenException("Vous n'avez pas le droit d'encaisser : faites régler le solde en caisse avant le retrait.");
    }
    const soldeApres = arrondir(Number(c.solde) - (paiement?.montant ?? 0));
    const motifCredit = dto.motifCredit?.trim() || null;
    if (soldeApres > 0) {
      if (!u.permissions.includes(PERMISSIONS.RETRAITS_CREDIT.code)) {
        throw new ForbiddenException({
          message: `Il reste ${formatMontant(soldeApres)} à payer. Encaissez le solde, ou demandez à un responsable d'autoriser la remise.`,
          donnees: { solde: soldeApres },
        });
      }
      if (!motifCredit) {
        throw new BadRequestException({
          message: `Il reste ${formatMontant(soldeApres)} à payer : indiquez le motif de l'autorisation exceptionnelle.`,
          donnees: { solde: soldeApres },
        });
      }
    }

    const retireePar = dto.retireePar?.trim() || null;
    const maintenant = new Date();
    const { id: retraitId, deja } = await executerUneFois(this.prisma, pressingId, cle, `POST /commandes/${commandeId}/retrait`, async (tx) => {
      let paiementId: number | null = null;
      if (paiement) {
        const p = await enregistrerMouvement(tx, {
          pressingId, commandeId, utilisateurId: u.id, type: TYPE_PAIEMENT.PAIEMENT,
          montant: paiement.montant, moyen: paiement.moyen, reference: paiement.reference, montantRecu: paiement.montantRecu,
        });
        paiementId = p.id;
      }
      // Solde relu dans la transaction (un autre poste a pu encaisser entre-temps)
      const { solde } = await tx.commande.findUniqueOrThrow({ where: { id: commandeId }, select: { solde: true } });
      const soldeRestant = Number(solde);
      if (soldeRestant > 0 && !motifCredit) {
        throw new ConflictException('Le solde a changé pendant la saisie : rechargez la commande.');
      }

      const retrait = await tx.retrait.create({
        data: {
          pressingId, commandeId, agenceId: c.agenceId, remisParId: u.id, retireePar, remisLe: maintenant,
          paiementId, soldeRestant, motifCredit: soldeRestant > 0 ? motifCredit : null, mode: 'COMPTOIR',
        },
      });
      // Remise conditionnée au statut lu plus haut : un vêtement modifié entre-temps fait échouer la remise
      const maj = await tx.vetement.updateMany({
        where: { id: { in: ids }, pressingId, commandeId, statut: { in: statutsRemettables } },
        data: { statut: STATUT_VETEMENT.DELIVERED, statutDepuis: maintenant, remisLe: maintenant, remisParId: u.id, retraitId: retrait.id },
      });
      if (maj.count !== ids.length) {
        throw new ConflictException('Un vêtement a changé de statut pendant la saisie : rechargez la commande.');
      }
      await tx.evenementProduction.createMany({
        data: choisis.map((v) => ({
          pressingId, vetementId: v.id, utilisateurId: u.id, agenceId: c.agenceId,
          ancienStatut: v.statut, nouveauStatut: STATUT_VETEMENT.DELIVERED, source: 'RETRAIT',
          commentaire: `Remis à ${retireePar ?? c.client.nomComplet}${soldeRestant > 0 ? ` · crédit autorisé : ${motifCredit}` : ''}`,
          survenuLe: maintenant,
        })),
      });
      await tx.commande.update({ where: { id: commandeId }, data: { retireePar: retireePar ?? undefined, remiseLe: maintenant } });
      await recalculerStatutCommande(tx, commandeId);
      return retrait.id;
    });

    if (!deja) {
      await this.audit.enregistrer({
        pressingId, utilisateurId: u.id, action: 'RETRAIT', entite: 'Commande', entiteId: commandeId,
        details: {
          numero: c.numero, retraitId, vetements: choisis.map((v) => v.code), retireePar,
          paiement: paiement ? { montant: paiement.montant, moyen: paiement.moyen } : undefined,
          creditAutorise: soldeApres > 0 ? { solde: soldeApres, motif: motifCredit } : undefined,
          partiel: restants.length > 0 || undefined,
        },
      });
    }
    return { retraitId, deja, commande: await this.commandes.detail(u, commandeId) };
  }
}

@Controller('commandes')
export class RetraitsController {
  constructor(private service: RetraitsService) {}

  /** Possible même si le pressing est suspendu : on ne retient pas les vêtements des clients. */
  @Post(':id/retrait')
  @Permissions(PERMISSIONS.RETRAITS_CONFIRMER.code)
  @AutoriseSiSuspendu()
  async confirmer(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ConfirmerRetraitDto,
    @UtilisateurCourant() u: UtilisateurConnecte,
    @Headers('idempotency-key') cle?: string,
  ) {
    const r = await this.service.confirmer(u, id, dto, cle);
    const nb = r.commande.retraits.find((x) => x.id === r.retraitId)?.vetements.length ?? dto.vetementIds.length;
    return avecMessage(r, r.deja ? 'Retrait déjà enregistré' : `${nb} vêtement(s) remis au client`);
  }
}

@Module({
  imports: [CommandesModule],
  controllers: [RetraitsController],
  providers: [RetraitsService],
})
export class RetraitsModule {}
