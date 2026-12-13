/**
 * =============================================================================
 * PRODUCTION : ATELIER, FICHE VÊTEMENT, SCANS (écrans E05, E06, E07 ; §5.6)
 * =============================================================================
 *   GET   /atelier                    vêtements en cours, par étape (filtres :
 *                                     agenceId, prestationId, priorite, recherche)
 *   GET   /vetements/:id              fiche vêtement + historique + actions possibles
 *   GET   /vetements/code/:code       retrouver un vêtement par son code (saisie manuelle)
 *   POST  /vetements/:id/statut       changer de statut (scan ou manuel)
 *   POST  /vetements/:id/scans        enregistrer un scan (historique des scans)
 *   PATCH /vetements/:id              emplacement physique (rayon, casier…)
 *   (photos d'état : POST /vetements/:id/photos, voir photos/photos.module.ts)
 *
 * Chaque changement est historisé : qui, quand, où (agence), comment (scan /
 * manuel) et pourquoi (commentaire) — RG-011, jamais supprimé.
 * =============================================================================
 */
import {
  BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException, Param,
  ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { PRIORITE, STATUT_COMMANDE, STATUT_VETEMENT, STATUTS_EN_PRODUCTION } from '../common/constantes';
import { avecMessage } from '../common/reponse';
import { etapesDuCircuit, etapeSuivante, recalculerStatutCommande, STATUTS_FINAUX, verifierChangement } from '../common/production';
import { CircuitComplet, Permissions, UneDesPermissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte, verifierAccesAgence } from '../auth/utilisateur-connecte';
import { CHAMPS_PHOTO } from '../photos/photos.module';

/** Colonnes de l'atelier, dans l'ordre d'affichage. */
const COLONNES_ATELIER = [STATUT_VETEMENT.RECEIVED, ...STATUTS_EN_PRODUCTION, STATUT_VETEMENT.ON_HOLD, STATUT_VETEMENT.READY];
const MAX_PAR_COLONNE = 100;
/** Deux scans du même vêtement par la même personne à moins de 10 s = un seul scan. */
const DELAI_DOUBLE_SCAN_MS = 10_000;

const STATUTS_DEMANDABLES = [STATUT_VETEMENT.RECEIVED, ...STATUTS_EN_PRODUCTION, STATUT_VETEMENT.ON_HOLD, STATUT_VETEMENT.READY];

export class FiltresAtelierDto {
  @IsOptional() @Type(() => Number) @IsInt() agenceId?: number;
  @IsOptional() @Type(() => Number) @IsInt() prestationId?: number;
  @IsOptional() @IsIn(Object.values(PRIORITE)) priorite?: string;
  /** Code vêtement ou numéro de commande */
  @IsOptional() @IsString() @MaxLength(60) recherche?: string;
}

export class ChangerStatutDto {
  @IsIn(STATUTS_DEMANDABLES, { message: 'Statut inconnu' }) nouveauStatut!: string;
  /** Obligatoire pour un blocage (motif) ou un retour en arrière */
  @IsOptional() @IsString() @MaxLength(300) commentaire?: string;
  @IsOptional() @IsIn(['SCAN', 'MANUEL']) source?: string;
  @IsOptional() @IsString() @MaxLength(60) emplacement?: string;
}

export class ModifierVetementDto {
  @IsOptional() @IsString() @MaxLength(60) emplacement?: string;
}

@Injectable()
export class VetementsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  // ---------------------------------------------------------------- Atelier
  async atelier(u: UtilisateurConnecte, f: FiltresAtelierDto) {
    const pressingId = exigerPressing(u);
    if (f.agenceId) verifierAccesAgence(u, f.agenceId);
    const where: Prisma.VetementWhereInput = {
      pressingId,
      statut: { in: COLONNES_ATELIER },
      prestationId: f.prestationId,
      commande: {
        agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds },
        statut: { not: STATUT_COMMANDE.CANCELLED },
        priorite: f.priorite,
      },
    };
    const texte = f.recherche?.trim();
    if (texte) where.OR = [{ code: { contains: texte } }, { commande: { numero: { contains: texte } } }];

    const [comptes, vetements] = await Promise.all([
      this.prisma.vetement.groupBy({ by: ['statut'], where, _count: true }),
      this.prisma.vetement.findMany({
        where,
        // Express d'abord, puis la date de retrait la plus proche
        orderBy: [{ commande: { priorite: 'asc' } }, { commande: { retraitPrevuLe: 'asc' } }, { code: 'asc' }],
        take: MAX_PAR_COLONNE * COLONNES_ATELIER.length,
        select: {
          id: true, code: true, libelle: true, statut: true, statutDepuis: true, motifBlocage: true, emplacement: true,
          couleur: true, circuit: true,
          prestation: { select: { nom: true } },
          commande: { select: { id: true, numero: true, priorite: true, retraitPrevuLe: true, agence: { select: { nom: true } } } },
        },
      }),
    ]);
    // « priorite: asc » trie EXPRESS avant NORMAL (ordre alphabétique)
    const avantBlocage = await this.statutsAvantBlocage(vetements.filter((v) => v.statut === STATUT_VETEMENT.ON_HOLD).map((v) => v.id));
    const total = new Map(comptes.map((c) => [c.statut, c._count]));
    return {
      colonnes: COLONNES_ATELIER.map((statut) => ({
        statut,
        total: total.get(statut) ?? 0,
        vetements: vetements
          .filter((v) => v.statut === statut)
          .slice(0, MAX_PAR_COLONNE)
          .map(({ circuit, ...v }) => ({
            ...v,
            etapeSuivante: etapeSuivante(circuit, v.statut),
            statutAvantBlocage: avantBlocage.get(v.id) ?? null,
          })),
      })),
    };
  }

  /** Étape à laquelle chaque vêtement bloqué se trouvait avant son blocage. */
  private async statutsAvantBlocage(ids: number[]) {
    if (ids.length === 0) return new Map<number, string>();
    const blocages = await this.prisma.evenementProduction.findMany({
      where: { vetementId: { in: ids }, nouveauStatut: STATUT_VETEMENT.ON_HOLD, NOT: { ancienStatut: STATUT_VETEMENT.ON_HOLD } },
      orderBy: { survenuLe: 'desc' },
      select: { vetementId: true, ancienStatut: true },
    });
    const resultat = new Map<number, string>();
    for (const b of blocages) if (!resultat.has(b.vetementId) && b.ancienStatut) resultat.set(b.vetementId, b.ancienStatut);
    return resultat;
  }

  // ---------------------------------------------------------------- Fiche
  private async charger(u: UtilisateurConnecte, id: number) {
    const pressingId = exigerPressing(u);
    const v = await this.prisma.vetement.findFirst({
      where: { id, pressingId },
      include: { commande: { select: { id: true, numero: true, agenceId: true, statut: true } } },
    });
    if (!v) throw new NotFoundException('Vêtement introuvable');
    if (!u.agenceIds.includes(v.commande.agenceId)) {
      throw new ForbiddenException("Ce vêtement appartient à une agence à laquelle vous n'avez pas accès.");
    }
    return v;
  }

  async fiche(u: UtilisateurConnecte, id: number) {
    await this.charger(u, id);
    const v = await this.prisma.vetement.findUniqueOrThrow({
      where: { id },
      include: {
        typeVetement: { select: { nom: true } },
        prestation: { select: { nom: true } },
        qrCodes: { where: { actif: true }, select: { jeton: true } },
        commande: {
          select: {
            id: true, numero: true, statut: true, priorite: true, deposeLe: true, retraitPrevuLe: true, observations: true,
            agence: { select: { id: true, nom: true } },
            client: { select: { nomComplet: true } },
            _count: { select: { vetements: true } },
          },
        },
        evenements: {
          orderBy: { survenuLe: 'desc' },
          take: 200,
          include: {
            utilisateur: { select: { matricule: true, nom: true, prenoms: true } },
            agence: { select: { nom: true } },
          },
        },
        photos: { orderBy: { creeLe: 'asc' }, select: CHAMPS_PHOTO },
        reclamations: { orderBy: { creeLe: 'desc' }, select: { id: true, type: true, statut: true, creeLe: true } },
      },
    });
    const { qrCodes, circuit, ...reste } = v;
    const avantBlocage = v.statut === STATUT_VETEMENT.ON_HOLD ? (await this.statutsAvantBlocage([id])).get(id) ?? null : null;
    return {
      ...reste,
      circuit,
      jeton: qrCodes[0]?.jeton ?? null,
      etapes: etapesDuCircuit(circuit),
      etapeSuivante: etapeSuivante(circuit, v.statut),
      statutAvantBlocage: avantBlocage,
      modifiable: !STATUTS_FINAUX.includes(v.statut),
    };
  }

  async parCode(u: UtilisateurConnecte, code: string) {
    const pressingId = exigerPressing(u);
    const v = await this.prisma.vetement.findFirst({
      where: { pressingId, code: code.trim().toUpperCase() },
      select: { id: true, code: true, commande: { select: { agenceId: true } } },
    });
    if (!v) throw new NotFoundException(`Aucun vêtement avec le code ${code.trim().toUpperCase()}`);
    if (!u.agenceIds.includes(v.commande.agenceId)) {
      throw new ForbiddenException("Ce vêtement appartient à une agence à laquelle vous n'avez pas accès.");
    }
    return { id: v.id, code: v.code };
  }

  // ---------------------------------------------------------------- Changements
  async changerStatut(u: UtilisateurConnecte, id: number, dto: ChangerStatutDto) {
    const v = await this.charger(u, id);
    if (v.commande.statut === STATUT_COMMANDE.CANCELLED) throw new BadRequestException('La commande de ce vêtement est annulée');
    const { retourArriere } = verifierChangement(v, dto);
    const commentaire = dto.commentaire?.trim() || null;
    const maintenant = new Date();

    const statutCommande = await this.prisma.$transaction(async (tx) => {
      // Mise à jour conditionnelle : si quelqu'un a changé le statut entre-temps, on refuse
      const maj = await tx.vetement.updateMany({
        where: { id, statut: v.statut },
        data: {
          statut: dto.nouveauStatut,
          statutDepuis: maintenant,
          motifBlocage: dto.nouveauStatut === STATUT_VETEMENT.ON_HOLD ? commentaire : null,
          ...(dto.emplacement !== undefined ? { emplacement: dto.emplacement.trim() || null } : {}),
        },
      });
      if (maj.count === 0) throw new ConflictException('Le statut de ce vêtement vient de changer. Actualisez la fiche.');
      await tx.evenementProduction.create({
        data: {
          pressingId: v.pressingId,
          vetementId: id,
          utilisateurId: u.id,
          agenceId: v.commande.agenceId,
          ancienStatut: v.statut,
          nouveauStatut: dto.nouveauStatut,
          source: dto.source ?? 'MANUEL',
          commentaire,
          survenuLe: maintenant,
        },
      });
      return recalculerStatutCommande(tx, v.commandeId);
    });

    if (dto.nouveauStatut === STATUT_VETEMENT.ON_HOLD || retourArriere) {
      await this.audit.enregistrer({
        pressingId: v.pressingId, utilisateurId: u.id, action: dto.nouveauStatut === STATUT_VETEMENT.ON_HOLD ? 'BLOCAGE' : 'RETOUR_ETAPE',
        entite: 'Vetement', entiteId: id, details: { code: v.code, de: v.statut, vers: dto.nouveauStatut, commentaire },
      });
    }
    return { vetement: await this.fiche(u, id), statutCommande };
  }

  /** Scan sans changement de statut : trace « qui a vu ce vêtement, quand ». */
  async enregistrerScan(u: UtilisateurConnecte, id: number) {
    const v = await this.charger(u, id);
    const dernier = await this.prisma.evenementProduction.findFirst({
      where: { vetementId: id, utilisateurId: u.id, source: 'SCAN' },
      orderBy: { survenuLe: 'desc' },
      select: { survenuLe: true },
    });
    if (dernier && Date.now() - dernier.survenuLe.getTime() < DELAI_DOUBLE_SCAN_MS) return { enregistre: false };
    await this.prisma.evenementProduction.create({
      data: {
        pressingId: v.pressingId, vetementId: id, utilisateurId: u.id, agenceId: v.commande.agenceId,
        ancienStatut: v.statut, nouveauStatut: v.statut, source: 'SCAN', commentaire: 'Scan',
      },
    });
    return { enregistre: true };
  }

  async modifier(u: UtilisateurConnecte, id: number, dto: ModifierVetementDto) {
    const v = await this.charger(u, id);
    if (STATUTS_FINAUX.includes(v.statut)) throw new BadRequestException('Ce vêtement ne peut plus être modifié');
    await this.prisma.vetement.update({ where: { id }, data: { emplacement: dto.emplacement?.trim() || null } });
    return this.fiche(u, id);
  }
}

@Controller()
export class VetementsController {
  constructor(private service: VetementsService) {}

  @Get('atelier')
  @CircuitComplet()
  @Permissions(PERMISSIONS.PRODUCTION_VOIR.code)
  atelier(@Query() filtres: FiltresAtelierDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.atelier(u, filtres);
  }

  @Get('vetements/code/:code')
  @UneDesPermissions(PERMISSIONS.PRODUCTION_VOIR.code, PERMISSIONS.COMMANDES_VOIR.code)
  parCode(@Param('code') code: string, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.parCode(u, code);
  }

  @Get('vetements/:id')
  @UneDesPermissions(PERMISSIONS.PRODUCTION_VOIR.code, PERMISSIONS.COMMANDES_VOIR.code)
  fiche(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.fiche(u, id);
  }

  @Post('vetements/:id/statut')
  @CircuitComplet()
  @Permissions(PERMISSIONS.PRODUCTION_MODIFIER.code)
  async changerStatut(@Param('id', ParseIntPipe) id: number, @Body() dto: ChangerStatutDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    const r = await this.service.changerStatut(u, id, dto);
    return avecMessage(r, `${r.vetement.code} : statut mis à jour`);
  }

  @Post('vetements/:id/scans')
  @UneDesPermissions(PERMISSIONS.PRODUCTION_VOIR.code, PERMISSIONS.COMMANDES_VOIR.code)
  scan(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.enregistrerScan(u, id);
  }

  @Patch('vetements/:id')
  @CircuitComplet()
  @Permissions(PERMISSIONS.PRODUCTION_MODIFIER.code)
  async modifier(@Param('id', ParseIntPipe) id: number, @Body() dto: ModifierVetementDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.modifier(u, id, dto), 'Emplacement enregistré');
  }
}

@Module({ controllers: [VetementsController], providers: [VetementsService] })
export class VetementsModule {}
