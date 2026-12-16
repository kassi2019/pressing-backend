/**
 * =============================================================================
 * COMMANDES, QR CODES ET IMPRESSIONS — routes de l'API
 * =============================================================================
 *   POST  /commandes                      créer (en-tête Idempotency-Key conseillé)
 *   GET   /commandes                      rechercher (numéro, client, téléphone, code vêtement)
 *   GET   /commandes/:id                  dossier complet (E04)
 *   POST  /commandes/:id/annuler          annuler avec motif
 *   POST  /commandes/:id/impressions      demander un ticket, les étiquettes, un reçu de paiement ou de retrait
 *   PATCH /impressions/:id                confirmer « imprimé » ou signaler un échec
 *   GET   /qr/:jeton                      résoudre un QR Code scanné (commande / vêtement)
 *
 * Impression (§5.8, RG-012) : chaque demande est enregistrée. La première
 * impression réussie est l'original ; les suivantes sont des DUPLICATA
 * (permission impression.reimprimer) qui gardent la référence de l'original.
 * Un document n'est compté « imprimé » qu'après confirmation (§12.3).
 * =============================================================================
 */
import {
  BadRequestException, Body, Controller, ForbiddenException, Get, Headers, Injectable, Module, NotFoundException, Param, ParseIntPipe,
  Patch, Post, Query,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSIONS } from '../common/permissions';
import { avecMessage } from '../common/reponse';
import { AutoriseSiSuspendu, Permissions, UneDesPermissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte } from '../auth/utilisateur-connecte';
import { AnnulerCommandeDto, CreerCommandeDto, DemanderImpressionDto, RechercheCommandesDto, ResultatImpressionDto } from './commandes.dto';
import { CommandesService } from './commandes.service';

@Injectable()
export class ImpressionsService {
  constructor(
    private prisma: PrismaService,
    private commandes: CommandesService,
  ) {}

  async demander(u: UtilisateurConnecte, commandeId: number, dto: DemanderImpressionDto) {
    const commande = await this.commandes.detail(u, commandeId); // contrôle pressing + agence
    let referenceId: string | null = null;
    if (dto.typeDocument === 'RECU_PAIEMENT') {
      if (!dto.referenceId || !commande.paiements.some((p) => p.id === dto.referenceId)) {
        throw new BadRequestException('Paiement introuvable pour cette commande');
      }
      referenceId = String(dto.referenceId);
    } else if (dto.typeDocument === 'RECU_RETRAIT') {
      if (!dto.referenceId || !commande.retraits.some((r) => r.id === dto.referenceId)) {
        throw new BadRequestException('Retrait introuvable pour cette commande');
      }
      referenceId = String(dto.referenceId);
    }
    const impression = await this.enregistrer(u, { commandeId, typeDocument: dto.typeDocument, referenceId });
    return { impression, commande };
  }

  /**
   * Enregistre une demande d'impression. Original ou DUPLICATA selon les
   * impressions déjà réussies du MÊME document (même commande, même type,
   * même paiement / retrait / session de caisse).
   */
  async enregistrer(u: UtilisateurConnecte, doc: { commandeId: number | null; typeDocument: string; referenceId: string | null }) {
    const pressingId = exigerPressing(u);
    const memeDocument = { pressingId, commandeId: doc.commandeId, typeDocument: doc.typeDocument, referenceId: doc.referenceId, statut: 'IMPRIME' };
    const original = await this.prisma.impression.findFirst({ where: memeDocument, orderBy: { id: 'asc' }, select: { id: true } });
    const dejaImprimees = original ? await this.prisma.impression.count({ where: memeDocument }) : 0;
    if (original && !u.permissions.includes(PERMISSIONS.IMPRESSION_REIMPRIMER.code)) {
      throw new ForbiddenException('Ce document a déjà été imprimé. La réimpression (duplicata) demande une autorisation.');
    }
    const impression = await this.prisma.impression.create({
      data: {
        pressingId,
        commandeId: doc.commandeId,
        typeDocument: doc.typeDocument,
        referenceId: doc.referenceId,
        statut: 'EN_ATTENTE',
        numeroCopie: dejaImprimees + 1,
        impressionOriginaleId: original?.id ?? null,
        demandeeParId: u.id,
      },
      select: { id: true, numeroCopie: true, typeDocument: true, referenceId: true, creeLe: true },
    });
    return { ...impression, duplicata: impression.numeroCopie > 1 };
  }

  async resultat(u: UtilisateurConnecte, id: number, dto: ResultatImpressionDto) {
    const pressingId = exigerPressing(u);
    const impression = await this.prisma.impression.findFirst({ where: { id, pressingId } });
    if (!impression) throw new NotFoundException('Impression introuvable');
    if (impression.demandeeParId !== u.id) throw new ForbiddenException('Seule la personne qui a lancé l’impression peut la confirmer');
    if (impression.statut !== 'EN_ATTENTE') throw new BadRequestException('Cette impression est déjà confirmée');
    // Imprimante A4 : demi-feuille restante (ou non) pour le prochain reçu de l'agence
    if (dto.statut === 'IMPRIME' && dto.demiFeuilleRestante !== undefined && impression.commandeId) {
      const commande = await this.prisma.commande.findFirst({ where: { id: impression.commandeId, pressingId }, select: { agenceId: true } });
      if (commande) {
        await this.prisma.agence.update({ where: { id: commande.agenceId }, data: { demiFeuilleDisponible: dto.demiFeuilleRestante } });
      }
    }
    return this.prisma.impression.update({
      where: { id },
      data: {
        statut: dto.statut,
        imprimeLe: dto.statut === 'IMPRIME' ? new Date() : null,
        messageErreur: dto.statut === 'ECHEC' ? dto.messageErreur?.trim() || 'Échec signalé par l’utilisateur' : null,
      },
      select: { id: true, statut: true, numeroCopie: true },
    });
  }
}

@Controller('commandes')
export class CommandesController {
  constructor(
    private service: CommandesService,
    private impressions: ImpressionsService,
  ) {}

  @Post()
  @Permissions(PERMISSIONS.COMMANDES_CREER.code)
  async creer(
    @Body() dto: CreerCommandeDto,
    @UtilisateurCourant() u: UtilisateurConnecte,
    @Headers('idempotency-key') cle?: string,
  ) {
    const { commande, dejaCreee } = await this.service.creer(u, dto, cle);
    return avecMessage(commande, dejaCreee ? `Commande ${commande.numero} déjà enregistrée` : `Commande ${commande.numero} créée`);
  }

  @Get()
  @Permissions(PERMISSIONS.COMMANDES_VOIR.code)
  rechercher(@Query() filtres: RechercheCommandesDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.rechercher(u, filtres);
  }

  @Get(':id')
  @Permissions(PERMISSIONS.COMMANDES_VOIR.code)
  detail(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.detail(u, id);
  }

  @Post(':id/annuler')
  @Permissions(PERMISSIONS.COMMANDES_ANNULER.code)
  async annuler(@Param('id', ParseIntPipe) id: number, @Body() dto: AnnulerCommandeDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    const commande = await this.service.annuler(u, id, dto);
    return avecMessage(commande, `Commande ${commande.numero} annulée`);
  }

  /** Réimprimer reste possible pour un pressing suspendu (aucune nouvelle vente) */
  @Post(':id/impressions')
  @Permissions(PERMISSIONS.COMMANDES_VOIR.code)
  @AutoriseSiSuspendu()
  demanderImpression(@Param('id', ParseIntPipe) id: number, @Body() dto: DemanderImpressionDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.impressions.demander(u, id, dto);
  }
}

@Controller('impressions')
export class ImpressionsController {
  constructor(private impressions: ImpressionsService) {}

  @Patch(':id')
  @Permissions(PERMISSIONS.COMMANDES_VOIR.code)
  @AutoriseSiSuspendu()
  resultat(@Param('id', ParseIntPipe) id: number, @Body() dto: ResultatImpressionDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.impressions.resultat(u, id, dto);
  }
}

@Controller('qr')
export class QrController {
  constructor(private service: CommandesService) {}

  @Get(':jeton')
  @UneDesPermissions(PERMISSIONS.COMMANDES_VOIR.code, PERMISSIONS.PRODUCTION_VOIR.code)
  resoudre(@Param('jeton') jeton: string, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.resoudreQr(u, jeton);
  }
}

@Module({
  controllers: [CommandesController, ImpressionsController, QrController],
  providers: [CommandesService, ImpressionsService],
  exports: [CommandesService, ImpressionsService],
})
export class CommandesModule {}
