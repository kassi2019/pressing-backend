/**
 * =============================================================================
 * FORMULES D'ABONNEMENT (forfaits) — /api/admin/formules (écran E15)
 * =============================================================================
 *   GET   /admin/formules        liste, avec le nombre de pressings abonnés
 *   POST  /admin/formules        créer une formule
 *   PATCH /admin/formules/:id    modifier le prix, les limites ; désactiver
 *
 * Limites : nombre d'agences actives, d'utilisateurs actifs, de commandes par
 * mois ; null = illimité. Modifier une formule ne touche PAS les abonnements
 * en cours (leurs conditions ont été copiées à la souscription) : la nouvelle
 * version s'applique aux nouvelles souscriptions et aux renouvellements.
 * Une formule désactivée n'est plus proposée, mais reste valable pour les
 * pressings qui l'ont déjà.
 * =============================================================================
 */
import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { STATUT_ABONNEMENT } from '../common/constantes';
import { avecMessage } from '../common/reponse';
import { Permissions, UneDesPermissions, UtilisateurCourant } from '../auth/decorateurs';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';

const LIMITE_MESSAGE = { message: 'La limite doit être un nombre entier supérieur à 0 (laisser vide = illimité)' };

export class CreerFormuleDto {
  @IsString()
  @Matches(/^[A-Za-z0-9_]{2,30}$/, { message: 'Le code doit faire 2 à 30 lettres, chiffres ou _ (ex. ESSENTIEL)' })
  code!: string;

  @IsString() @IsNotEmpty({ message: 'Le libellé est obligatoire' }) @MaxLength(120) libelle!: string;

  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Prix invalide' }) @Min(0) @Max(100_000_000)
  prixMensuel!: number;

  /** null = illimité */
  @ValidateIf((_o, v) => v !== null) @IsInt(LIMITE_MESSAGE) @Min(1, LIMITE_MESSAGE) maxAgences!: number | null;
  @ValidateIf((_o, v) => v !== null) @IsInt(LIMITE_MESSAGE) @Min(1, LIMITE_MESSAGE) maxUtilisateurs!: number | null;
  @ValidateIf((_o, v) => v !== null) @IsInt(LIMITE_MESSAGE) @Min(1, LIMITE_MESSAGE) maxCommandesParMois!: number | null;
}

/** Le code ne change pas : il identifie la formule (données initiales, exports). */
export class ModifierFormuleDto extends PartialType(OmitType(CreerFormuleDto, ['code'] as const)) {
  @IsOptional() @IsBoolean() actif?: boolean;
}

@Injectable()
export class FormulesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async lister() {
    const maintenant = new Date();
    const [formules, abonnes] = await Promise.all([
      this.prisma.formuleAbonnement.findMany({ orderBy: [{ actif: 'desc' }, { prixMensuel: 'asc' }] }),
      // Pressings dont l'abonnement en cours utilise chaque formule
      this.prisma.abonnement.groupBy({
        by: ['formuleId'],
        where: {
          statut: STATUT_ABONNEMENT.ACTIF,
          debutLe: { lte: maintenant },
          OR: [{ finLe: null }, { finLe: { gte: maintenant } }],
        },
        _count: true,
      }),
    ]);
    const parFormule = new Map(abonnes.map((a) => [a.formuleId, a._count]));
    return formules.map((f) => ({ ...f, nbAbonnes: parFormule.get(f.id) ?? 0 }));
  }

  async creer(admin: UtilisateurConnecte, dto: CreerFormuleDto) {
    const formule = await this.prisma.formuleAbonnement.create({
      data: { ...dto, code: dto.code.toUpperCase(), libelle: dto.libelle.trim() },
    });
    await this.audit.enregistrer({ utilisateurId: admin.id, action: 'CREATION', entite: 'FormuleAbonnement', entiteId: formule.id, details: dto });
    return formule;
  }

  async modifier(admin: UtilisateurConnecte, id: number, dto: ModifierFormuleDto) {
    const avant = await this.prisma.formuleAbonnement.findUnique({ where: { id } });
    if (!avant) throw new NotFoundException('Formule introuvable');
    const formule = await this.prisma.formuleAbonnement.update({
      where: { id },
      data: { ...dto, libelle: dto.libelle?.trim() },
    });
    // Le journal garde l'ancienne et la nouvelle version
    await this.audit.enregistrer({
      utilisateurId: admin.id, action: 'MODIFICATION', entite: 'FormuleAbonnement', entiteId: id,
      details: {
        avant: { prixMensuel: Number(avant.prixMensuel), maxAgences: avant.maxAgences, maxUtilisateurs: avant.maxUtilisateurs, maxCommandesParMois: avant.maxCommandesParMois, actif: avant.actif },
        apres: dto,
      },
    });
    return formule;
  }
}

@Controller('admin/formules')
@Permissions(PERMISSIONS.PLATEFORME_ABONNEMENTS.code)
export class FormulesController {
  constructor(private service: FormulesService) {}

  /** Lecture : aussi pour la création d'un pressing (choix de la formule). */
  @Get()
  @Permissions()
  @UneDesPermissions(PERMISSIONS.PLATEFORME_PRESSINGS.code, PERMISSIONS.PLATEFORME_ABONNEMENTS.code)
  lister() {
    return this.service.lister();
  }

  @Post()
  async creer(@Body() dto: CreerFormuleDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.creer(u, dto), 'Formule créée');
  }

  @Patch(':id')
  async modifier(@Param('id', ParseIntPipe) id: number, @Body() dto: ModifierFormuleDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    const formule = await this.service.modifier(u, id, dto);
    const message = dto.actif === false
      ? 'Formule désactivée : elle ne sera plus proposée'
      : 'Formule modifiée. Les abonnements en cours gardent leurs conditions ; la nouvelle version s’applique aux prochaines souscriptions.';
    return avecMessage(formule, message);
  }
}

@Module({ controllers: [FormulesController], providers: [FormulesService] })
export class FormulesModule {}
