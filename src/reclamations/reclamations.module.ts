/**
 * =============================================================================
 * RÉCLAMATIONS / ANOMALIES (cahier §4.5, écran E10, test T13)
 * =============================================================================
 *   GET  /reclamations                 liste filtrée (statut, type, agence, dates,
 *                                      recherche) + nombre par statut
 *   GET  /reclamations/responsables    personnes pouvant traiter une réclamation
 *   GET  /reclamations/:id             fiche : commande, vêtement, photos, historique
 *   POST /reclamations                 créer (liée à la commande et, si possible,
 *                                      au vêtement concerné)
 *   POST /reclamations/:id/suivis      faire avancer : prise en charge, commentaire,
 *                                      responsable, décision, clôture
 *   POST /reclamations/:id/photos      joindre une photo
 *
 * Circuit : OUVERTE → EN_COURS → RESOLUE | REJETEE → CLOTUREE
 *   - une décision est obligatoire pour résoudre ou rejeter ;
 *   - une réclamation résolue ou rejetée peut être reprise (EN_COURS) tant
 *     qu'elle n'est pas clôturée ; une réclamation clôturée est définitive ;
 *   - une seule réclamation active (ouverte ou en cours) par commande (§10.3),
 *     garantie aussi par un index unique filtré en base ;
 *   - chaque étape est historisée (table suivis_reclamations) et journalisée.
 *
 * Un pressing suspendu peut encore traiter ses réclamations (service après-vente).
 * =============================================================================
 */
import {
  BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException, Param,
  ParseIntPipe, Post, Query, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsPositive, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { STATUT_RECLAMATION, STATUTS_RECLAMATION_ACTIFS, TYPE_PHOTO, TYPE_RECLAMATION } from '../common/constantes';
import { avecMessage } from '../common/reponse';
import { AutoriseSiSuspendu, Permissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte, verifierAccesAgence } from '../auth/utilisateur-connecte';
import { AjouterPhotoDto, CHAMPS_PHOTO, FichierRecu, PhotosService, recevoirPhoto } from '../photos/photos.module';

const S = STATUT_RECLAMATION;
const TAILLE_PAGE = 50;
const personne = { select: { id: true, matricule: true, nom: true, prenoms: true } } as const;

/** Passages de statut autorisés. */
const TRANSITIONS: Record<string, string[]> = {
  [S.OUVERTE]: [S.EN_COURS, S.RESOLUE, S.REJETEE],
  [S.EN_COURS]: [S.RESOLUE, S.REJETEE],
  [S.RESOLUE]: [S.CLOTUREE, S.EN_COURS],
  [S.REJETEE]: [S.CLOTUREE, S.EN_COURS],
  [S.CLOTUREE]: [],
};

const LIBELLE_STATUT: Record<string, string> = {
  OUVERTE: 'Ouverte', EN_COURS: 'En cours', RESOLUE: 'Résolue', REJETEE: 'Rejetée', CLOTUREE: 'Clôturée',
};

// ----------------------------------------------------------------------------- DTO

export class RechercheReclamationsDto {
  /** ACTIVES = ouvertes + en cours */
  @IsOptional() @IsIn([...Object.values(S), 'ACTIVES']) statut?: string;
  @IsOptional() @IsIn(Object.values(TYPE_RECLAMATION)) type?: string;
  @IsOptional() @Type(() => Number) @IsInt() agenceId?: number;
  @IsOptional() @Type(() => Number) @IsInt() commandeId?: number;
  @IsOptional() @Type(() => Number) @IsInt() clientId?: number;
  @IsOptional() @IsDateString() du?: string;
  @IsOptional() @IsDateString() au?: string;
  /** Numéro de commande, nom ou téléphone du client */
  @IsOptional() @IsString() @MaxLength(80) recherche?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}

export class CreerReclamationDto {
  @Type(() => Number) @IsInt() @IsPositive() commandeId!: number;
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() vetementId?: number;
  @IsIn(Object.values(TYPE_RECLAMATION), { message: 'Type de réclamation inconnu' }) type!: string;
  @IsString() @MinLength(5, { message: 'Décrivez la réclamation (5 caractères au moins)' }) @MaxLength(1000) description!: string;
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() responsableId?: number;
}

export class SuiviReclamationDto {
  /** Nouveau statut ; absent = simple commentaire ou changement de responsable */
  @IsOptional() @IsIn(Object.values(S)) statut?: string;
  @IsOptional() @IsString() @MaxLength(1000) commentaire?: string;
  /** Obligatoire pour RESOLUE ou REJETEE (si pas déjà renseignée) */
  @IsOptional() @IsString() @MaxLength(1000) decision?: string;
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() responsableId?: number;
}

/** Période « du … au … » (dates du jour, bornes incluses). */
function periode(du?: string, au?: string) {
  if (!du && !au) return undefined;
  const fin = au ? new Date(au) : undefined;
  if (fin) fin.setUTCHours(23, 59, 59, 999);
  return { gte: du ? new Date(du) : undefined, lte: fin };
}

const estDoublonActif = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

// ----------------------------------------------------------------------------- Service

@Injectable()
export class ReclamationsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private photos: PhotosService,
  ) {}

  async lister(u: UtilisateurConnecte, f: RechercheReclamationsDto) {
    const pressingId = exigerPressing(u);
    if (f.agenceId) verifierAccesAgence(u, f.agenceId);
    const recherche = f.recherche?.trim();
    const chiffres = recherche?.replace(/\D/g, '');
    const base: Prisma.ReclamationWhereInput = {
      pressingId,
      type: f.type,
      creeLe: periode(f.du, f.au),
      commandeId: f.commandeId,
      commande: {
        agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds },
        clientId: f.clientId,
        ...(recherche
          ? {
              OR: [
                { numero: { contains: recherche } },
                { client: { nomComplet: { contains: recherche } } },
                ...(chiffres && chiffres.length >= 4 ? [{ client: { telephone: { contains: chiffres } } }] : []),
              ],
            }
          : {}),
      },
    };
    const where: Prisma.ReclamationWhereInput = {
      ...base,
      statut: f.statut === 'ACTIVES' ? { in: STATUTS_RECLAMATION_ACTIFS } : f.statut,
    };
    const page = f.page ?? 1;
    const [total, elements, parStatut] = await Promise.all([
      this.prisma.reclamation.count({ where }),
      this.prisma.reclamation.findMany({
        where,
        orderBy: { creeLe: 'desc' },
        skip: (page - 1) * TAILLE_PAGE,
        take: TAILLE_PAGE,
        select: {
          id: true, type: true, statut: true, description: true, creeLe: true, clotureeLe: true,
          commande: { select: { id: true, numero: true, client: { select: { id: true, nomComplet: true } } } },
          vetement: { select: { id: true, code: true, libelle: true } },
          agence: { select: { id: true, nom: true } },
          responsable: personne,
          _count: { select: { photos: true } },
        },
      }),
      // Compteurs des onglets : mêmes filtres, sauf le statut
      this.prisma.reclamation.groupBy({ by: ['statut'], where: base, _count: true }),
    ]);
    return {
      elements, total, page, taille: TAILLE_PAGE,
      parStatut: Object.fromEntries(parStatut.map((s) => [s.statut, s._count])),
    };
  }

  /** Personnes actives du pressing qui peuvent traiter les réclamations. */
  async responsables(u: UtilisateurConnecte) {
    const pressingId = exigerPressing(u);
    return this.prisma.utilisateur.findMany({
      where: {
        pressingId, actif: true,
        utilisateursRoles: {
          some: { role: { rolesPermissions: { some: { permission: { code: PERMISSIONS.RECLAMATIONS_GERER.code } } } } },
        },
      },
      orderBy: [{ nom: 'asc' }, { prenoms: 'asc' }],
      select: personne.select,
    });
  }

  private async charger(u: UtilisateurConnecte, id: number) {
    const pressingId = exigerPressing(u);
    const r = await this.prisma.reclamation.findFirst({
      where: { id, pressingId },
      include: { commande: { select: { id: true, numero: true, agenceId: true } } },
    });
    if (!r) throw new NotFoundException('Réclamation introuvable');
    if (!u.agenceIds.includes(r.commande.agenceId)) {
      throw new ForbiddenException("Cette réclamation concerne une agence à laquelle vous n'avez pas accès.");
    }
    return r;
  }

  async fiche(u: UtilisateurConnecte, id: number) {
    await this.charger(u, id);
    const r = await this.prisma.reclamation.findUniqueOrThrow({
      where: { id },
      include: {
        agence: { select: { id: true, nom: true } },
        commande: {
          select: {
            id: true, numero: true, statut: true, deposeLe: true, retraitPrevuLe: true, remiseLe: true,
            montantTotal: true, montantPaye: true, solde: true,
            client: { select: { id: true, nomComplet: true, telephone: true } },
            vetements: { orderBy: { code: 'asc' }, select: { id: true, code: true, libelle: true, statut: true } },
          },
        },
        vetement: {
          select: {
            id: true, code: true, libelle: true, statut: true, couleur: true, marque: true, defauts: true, observations: true,
            // Photos prises au dépôt : éléments de constat (§4.5)
            photos: { orderBy: { creeLe: 'asc' }, select: CHAMPS_PHOTO },
          },
        },
        responsable: personne,
        creePar: personne,
        photos: { orderBy: { creeLe: 'asc' }, select: CHAMPS_PHOTO },
        suivis: { orderBy: { creeLe: 'desc' }, include: { utilisateur: personne } },
      },
    });
    return { ...r, transitions: TRANSITIONS[r.statut] ?? [] };
  }

  async creer(u: UtilisateurConnecte, dto: CreerReclamationDto) {
    const pressingId = exigerPressing(u);
    const c = await this.prisma.commande.findFirst({
      where: { id: dto.commandeId, pressingId },
      select: { id: true, numero: true, agenceId: true, vetements: { select: { id: true, code: true } } },
    });
    if (!c) throw new NotFoundException('Commande introuvable');
    verifierAccesAgence(u, c.agenceId);
    const vetement = dto.vetementId ? c.vetements.find((v) => v.id === dto.vetementId) : undefined;
    if (dto.vetementId && !vetement) throw new BadRequestException("Ce vêtement n'appartient pas à la commande");
    if (dto.responsableId) await this.verifierResponsable(pressingId, dto.responsableId);

    await this.refuserSiActive(pressingId, c.id);
    let id: number;
    try {
      id = await this.prisma.$transaction(async (tx) => {
        const r = await tx.reclamation.create({
          data: {
            pressingId, agenceId: c.agenceId, commandeId: c.id, vetementId: vetement?.id ?? null,
            type: dto.type, description: dto.description.trim(),
            responsableId: dto.responsableId ?? null, creeParId: u.id,
          },
        });
        await tx.suiviReclamation.create({
          data: { pressingId, reclamationId: r.id, utilisateurId: u.id, nouveauStatut: S.OUVERTE, commentaire: 'Réclamation enregistrée' },
        });
        return r.id;
      });
    } catch (e) {
      // Deux postes ont créé une réclamation sur la même commande au même moment
      if (estDoublonActif(e)) await this.refuserSiActive(pressingId, c.id);
      throw e;
    }

    await this.audit.enregistrer({
      pressingId, utilisateurId: u.id, action: 'CREATION', entite: 'Reclamation', entiteId: id,
      details: { commande: c.numero, vetement: vetement?.code, type: dto.type },
    });
    return this.fiche(u, id);
  }

  /** Refuse une 2e réclamation active sur une commande, en indiquant celle qui existe. */
  private async refuserSiActive(pressingId: number, commandeId: number) {
    const active = await this.prisma.reclamation.findFirst({
      where: { pressingId, commandeId, statut: { in: STATUTS_RECLAMATION_ACTIFS } },
      select: { id: true },
    });
    if (active) {
      throw new ConflictException({
        message: 'Une réclamation est déjà en cours pour cette commande : complétez-la plutôt que d’en créer une autre.',
        donnees: { reclamationId: active.id },
      });
    }
  }

  private async verifierResponsable(pressingId: number, responsableId: number) {
    const ok = await this.prisma.utilisateur.count({ where: { id: responsableId, pressingId, actif: true } });
    if (!ok) throw new BadRequestException('Responsable inconnu ou inactif');
  }

  async suivre(u: UtilisateurConnecte, id: number, dto: SuiviReclamationDto) {
    const pressingId = exigerPressing(u);
    const r = await this.charger(u, id);
    const commentaire = dto.commentaire?.trim() || null;
    const decision = dto.decision?.trim() || null;
    const nouveau = dto.statut && dto.statut !== r.statut ? dto.statut : null;
    const changeResponsable = dto.responsableId !== undefined && dto.responsableId !== r.responsableId;

    if (r.statut === S.CLOTUREE) throw new BadRequestException('Réclamation clôturée : elle ne peut plus être modifiée.');
    if (!nouveau && !commentaire && !decision && !changeResponsable) throw new BadRequestException('Rien à enregistrer');
    if (nouveau && !TRANSITIONS[r.statut].includes(nouveau)) {
      throw new BadRequestException(`Passage impossible : ${LIBELLE_STATUT[r.statut]} → ${LIBELLE_STATUT[nouveau]}`);
    }
    if (nouveau && [S.RESOLUE, S.REJETEE].includes(nouveau as never) && !decision) {
      throw new BadRequestException('Indiquez la décision prise (geste commercial, remboursement, retraitement, refus motivé…).');
    }
    if (nouveau === S.EN_COURS && [S.RESOLUE, S.REJETEE].includes(r.statut as never) && !commentaire) {
      throw new BadRequestException('Indiquez pourquoi la réclamation est reprise.');
    }
    if (decision && !nouveau && ![S.OUVERTE, S.EN_COURS].includes(r.statut as never)) {
      throw new BadRequestException('La décision ne se modifie plus : reprenez la réclamation pour la changer.');
    }
    if (changeResponsable && dto.responsableId) await this.verifierResponsable(pressingId, dto.responsableId);

    // Prise en charge sans responsable désigné : celui qui la prend en charge
    const responsableId = changeResponsable
      ? dto.responsableId
      : nouveau === S.EN_COURS && !r.responsableId ? u.id : undefined;

    const maintenant = new Date();
    try {
      await this.prisma.$transaction(async (tx) => {
        // Statut relu dans la mise à jour : deux personnes ne font pas avancer la même réclamation en même temps
        const maj = await tx.reclamation.updateMany({
          where: { id, statut: r.statut },
          data: {
            statut: nouveau ?? undefined,
            decision: decision ?? undefined,
            responsableId,
            clotureeLe: nouveau === S.CLOTUREE ? maintenant : nouveau === S.EN_COURS ? null : undefined,
          },
        });
        if (maj.count !== 1) throw new ConflictException('La réclamation a été modifiée par quelqu’un d’autre : rechargez la page.');

        const lignes = [
          commentaire,
          decision ? `Décision : ${decision}` : null,
          changeResponsable ? `Responsable : ${await this.nomUtilisateur(tx, dto.responsableId)}` : null,
        ].filter(Boolean);
        await tx.suiviReclamation.create({
          data: {
            pressingId, reclamationId: id, utilisateurId: u.id, creeLe: maintenant,
            ancienStatut: nouveau ? r.statut : null, nouveauStatut: nouveau,
            commentaire: lignes.join('\n') || null,
          },
        });
      });
    } catch (e) {
      // Reprise d'une réclamation alors qu'une autre est déjà active sur la commande
      if (estDoublonActif(e)) await this.refuserSiActive(pressingId, r.commandeId);
      throw e;
    }

    await this.audit.enregistrer({
      pressingId, utilisateurId: u.id, action: nouveau ? `RECLAMATION_${nouveau}` : 'MODIFICATION', entite: 'Reclamation', entiteId: id,
      details: { commande: r.commande.numero, ancienStatut: r.statut, nouveauStatut: nouveau ?? undefined, decision: decision ?? undefined, responsableId },
    });
    return this.fiche(u, id);
  }

  private async nomUtilisateur(tx: Prisma.TransactionClient, id?: number) {
    if (!id) return 'aucun';
    const p = await tx.utilisateur.findUnique({ where: { id }, select: { matricule: true, nom: true, prenoms: true } });
    return p ? `${[p.prenoms, p.nom].filter(Boolean).join(' ')} (${p.matricule})` : 'inconnu';
  }

  async ajouterPhoto(u: UtilisateurConnecte, id: number, fichier: FichierRecu | undefined, dto: AjouterPhotoDto) {
    const r = await this.charger(u, id);
    if (r.statut === S.CLOTUREE) throw new BadRequestException('Réclamation clôturée : impossible d’ajouter une photo.');
    const photo = await this.photos.enregistrer(u, fichier, { reclamationId: id }, TYPE_PHOTO.RECLAMATION, dto.legende);
    await this.audit.enregistrer({
      pressingId: r.pressingId, utilisateurId: u.id, action: 'PHOTO', entite: 'Reclamation', entiteId: id, details: { photoId: photo.id },
    });
    return photo;
  }
}

// ----------------------------------------------------------------------------- Contrôleur

@Controller('reclamations')
export class ReclamationsController {
  constructor(private service: ReclamationsService) {}

  @Get()
  @Permissions(PERMISSIONS.RECLAMATIONS_VOIR.code)
  lister(@Query() f: RechercheReclamationsDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.lister(u, f);
  }

  @Get('responsables')
  @Permissions(PERMISSIONS.RECLAMATIONS_VOIR.code)
  responsables(@UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.responsables(u);
  }

  @Get(':id')
  @Permissions(PERMISSIONS.RECLAMATIONS_VOIR.code)
  fiche(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.fiche(u, id);
  }

  @Post()
  @Permissions(PERMISSIONS.RECLAMATIONS_GERER.code)
  @AutoriseSiSuspendu()
  async creer(@Body() dto: CreerReclamationDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.creer(u, dto), 'Réclamation enregistrée');
  }

  @Post(':id/suivis')
  @Permissions(PERMISSIONS.RECLAMATIONS_GERER.code)
  @AutoriseSiSuspendu()
  async suivre(@Param('id', ParseIntPipe) id: number, @Body() dto: SuiviReclamationDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    const r = await this.service.suivre(u, id, dto);
    const message = dto.statut === S.CLOTUREE ? 'Réclamation clôturée' : dto.statut ? `Réclamation : ${LIBELLE_STATUT[r.statut]}` : 'Suivi enregistré';
    return avecMessage(r, message);
  }

  @Post(':id/photos')
  @Permissions(PERMISSIONS.RECLAMATIONS_GERER.code)
  @AutoriseSiSuspendu()
  @UseInterceptors(recevoirPhoto())
  async ajouterPhoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() fichier: FichierRecu | undefined,
    @Body() dto: AjouterPhotoDto,
    @UtilisateurCourant() u: UtilisateurConnecte,
  ) {
    return avecMessage(await this.service.ajouterPhoto(u, id, fichier, dto), 'Photo ajoutée');
  }
}

@Module({
  controllers: [ReclamationsController],
  providers: [ReclamationsService],
})
export class ReclamationsModule {}
