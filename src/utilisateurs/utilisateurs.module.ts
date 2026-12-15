/**
 * =============================================================================
 * UTILISATEURS DU PRESSING — /api/utilisateurs (écran E14)
 * =============================================================================
 *   GET   /utilisateurs                     liste du personnel du pressing
 *   POST  /utilisateurs                     créer (matricule généré automatiquement)
 *   PATCH /utilisateurs/:id                 modifier infos, rôles, agences, menus, actif
 *   POST  /utilisateurs/:id/mot-de-passe    réinitialiser le mot de passe
 *
 * Sécurité :
 *   - rôles et agences doivent appartenir au pressing (ou être des rôles standards) ;
 *   - on ne peut pas se désactiver soi-même ni retirer son propre rôle de gérant ;
 *   - le nouveau mot de passe est provisoire : changement exigé à la connexion ;
 *   - menus : liste des menus visibles (common/menus.ts) ; [] ou null = menus
 *     selon les rôles. Chaque menu coché accorde ses permissions.
 * =============================================================================
 */
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,

  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS, ROLE_TOUTES_AGENCES } from '../common/permissions';
import { avecMessage } from '../common/reponse';
import { prochainMatricule } from '../common/matricule';
import { CODES_MENUS } from '../common/menus';
import { verifierLimiteUtilisateurs } from '../common/abonnement';
import { MESSAGE_MOT_DE_PASSE, REGLE_MOT_DE_PASSE } from '../auth/auth.dto';
import { Permissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte } from '../auth/utilisateur-connecte';

class ChampsUtilisateurDto {
  @IsOptional() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(80) nom?: string;
  @IsOptional() @IsString() @MaxLength(120) prenoms?: string;
  @IsOptional() @IsString() @MaxLength(30) telephone?: string;
  @IsOptional() @IsEmail({}, { message: 'Adresse e-mail invalide' }) @MaxLength(180) email?: string;
  @IsOptional() @IsNumber() @Min(0) @Max(100) remiseMaxPct?: number;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Choisissez au moins un rôle' })
  @IsInt({ each: true })
  roleIds?: number[];

  @IsOptional() @IsArray() @IsInt({ each: true }) agenceIds?: number[];

  /** Menus visibles ; [] ou null = menus selon les rôles ; absent = inchangé */
  @IsOptional()
  @IsArray()
  @IsIn(CODES_MENUS, { each: true, message: 'Menu inconnu' })
  menus?: string[] | null;
}

export class CreerUtilisateurDto extends ChampsUtilisateurDto {
  @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(80) declare nom: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Choisissez au moins un rôle' })
  @IsInt({ each: true })
  declare roleIds: number[];

  @IsString() @Matches(REGLE_MOT_DE_PASSE, { message: MESSAGE_MOT_DE_PASSE }) motDePasse!: string;
}

export class ModifierUtilisateurDto extends ChampsUtilisateurDto {
  @IsOptional() @IsBoolean() actif?: boolean;
}

export class ReinitialiserMdpDto {
  @IsString() @Matches(REGLE_MOT_DE_PASSE, { message: MESSAGE_MOT_DE_PASSE }) motDePasse!: string;
}

/** Champs renvoyés au frontend (jamais le mot de passe). */
const SELECTION = {
  id: true,
  matricule: true,
  nom: true,
  prenoms: true,
  telephone: true,
  email: true,
  actif: true,
  doitChangerMdp: true,
  remiseMaxPct: true,
  derniereConnexion: true,
  bloqueJusquA: true,
  creeLe: true,
  modifieLe: true,
  photoCle: true,
  utilisateursMenus: { select: { menuCode: true } },
  utilisateursRoles: { select: { role: { select: { id: true, code: true, libelle: true } } } },
  utilisateursAgences: { select: { agence: { select: { id: true, code: true, nom: true } } } },
} as const;

@Injectable()
export class UtilisateursService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async lister(u: UtilisateurConnecte) {
    const liste = await this.prisma.utilisateur.findMany({
      where: { pressingId: exigerPressing(u) },
      select: SELECTION,
      orderBy: [{ actif: 'desc' }, { nom: 'asc' }],
    });
    return liste.map(aplatir);
  }

  async creer(u: UtilisateurConnecte, dto: CreerUtilisateurDto) {
    const pressingId = exigerPressing(u);
    await verifierLimiteUtilisateurs(this.prisma, pressingId);
    await this.verifierRolesEtAgences(pressingId, dto.roleIds, dto.agenceIds);

    const cree = await this.prisma.$transaction(async (tx) => {
      const matricule = await prochainMatricule(tx, pressingId);
      return tx.utilisateur.create({
        data: {
          pressingId,
          matricule,
          nom: dto.nom,
          prenoms: dto.prenoms,
          telephone: dto.telephone,
          email: dto.email,
          remiseMaxPct: dto.remiseMaxPct ?? 0,
          motDePasseHash: await bcrypt.hash(dto.motDePasse, 10),
          doitChangerMdp: true,
          utilisateursRoles: { create: dto.roleIds.map((roleId) => ({ roleId, pressingId })) },
          utilisateursAgences: { create: (dto.agenceIds ?? []).map((agenceId) => ({ agenceId, pressingId })) },
          utilisateursMenus: { create: [...new Set(dto.menus ?? [])].map((menuCode) => ({ menuCode, pressingId })) },
        },
        select: SELECTION,
      });
    });

    await this.audit.enregistrer({
      pressingId,
      utilisateurId: u.id,
      action: 'CREATION',
      entite: 'Utilisateur',
      entiteId: String(cree.id),
      details: { matricule: cree.matricule, roleIds: dto.roleIds, agenceIds: dto.agenceIds, menus: dto.menus },
    });
    return aplatir(cree);
  }

  async modifier(u: UtilisateurConnecte, id: number, dto: ModifierUtilisateurDto) {
    const pressingId = exigerPressing(u);
    const existant = await this.prisma.utilisateur.findFirst({ where: { id, pressingId } });
    if (!existant) throw new NotFoundException('Utilisateur introuvable');
    await this.verifierRolesEtAgences(pressingId, dto.roleIds, dto.agenceIds);

    if (id === u.id) {
      if (dto.actif === false) throw new BadRequestException('Vous ne pouvez pas désactiver votre propre compte.');
      if (dto.roleIds && u.roles.some((r) => r.code === ROLE_TOUTES_AGENCES)) {
        const roles = await this.prisma.role.findMany({ where: { id: { in: dto.roleIds } } });
        if (!roles.some((r) => r.code === ROLE_TOUTES_AGENCES)) {
          throw new BadRequestException('Vous ne pouvez pas retirer votre propre rôle de gérant.');
        }
      }
    }
    if (dto.actif === true && !existant.actif) await verifierLimiteUtilisateurs(this.prisma, pressingId);

    const { roleIds, agenceIds, menus, ...champs } = dto;
    const modifie = await this.prisma.$transaction(async (tx) => {
      if (roleIds) {
        await tx.utilisateurRole.deleteMany({ where: { utilisateurId: id } });
        await tx.utilisateurRole.createMany({ data: roleIds.map((roleId) => ({ utilisateurId: id, roleId, pressingId })) });
      }
      if (agenceIds) {
        await tx.utilisateurAgence.deleteMany({ where: { utilisateurId: id } });
        await tx.utilisateurAgence.createMany({ data: agenceIds.map((agenceId) => ({ utilisateurId: id, agenceId, pressingId })) });
      }
      if (menus !== undefined) {
        await tx.utilisateurMenu.deleteMany({ where: { utilisateurId: id } });
        const codes = [...new Set(menus ?? [])];
        if (codes.length) await tx.utilisateurMenu.createMany({ data: codes.map((menuCode) => ({ utilisateurId: id, menuCode, pressingId })) });
      }
      return tx.utilisateur.update({ where: { id }, data: champs, select: SELECTION });
    });

    // Désactivation : on coupe aussi ses sessions en cours
    if (dto.actif === false) {
      await this.prisma.jetonRenouvellement.updateMany({ where: { utilisateurId: id, revoqueLe: null }, data: { revoqueLe: new Date() } });
    }
    await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'Utilisateur', entiteId: String(id), details: dto });
    return aplatir(modifie);
  }

  async reinitialiserMotDePasse(u: UtilisateurConnecte, id: number, motDePasse: string) {
    const pressingId = exigerPressing(u);
    const existant = await this.prisma.utilisateur.findFirst({ where: { id, pressingId } });
    if (!existant) throw new NotFoundException('Utilisateur introuvable');

    await this.prisma.utilisateur.update({
      where: { id },
      data: { motDePasseHash: await bcrypt.hash(motDePasse, 10), doitChangerMdp: true, echecsConnexion: 0, bloqueJusquA: null },
    });
    await this.prisma.jetonRenouvellement.updateMany({ where: { utilisateurId: id, revoqueLe: null }, data: { revoqueLe: new Date() } });
    await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'REINITIALISATION_MOT_DE_PASSE', entite: 'Utilisateur', entiteId: String(id) });
  }

  /** Isolation : les rôles et agences choisis doivent appartenir au pressing. */
  private async verifierRolesEtAgences(pressingId: number, roleIds?: number[], agenceIds?: number[]) {
    if (roleIds?.length) {
      const nombre = await this.prisma.role.count({
        where: { id: { in: roleIds }, OR: [{ pressingId }, { pressingId: null }] },
      });
      if (nombre !== new Set(roleIds).size) throw new BadRequestException('Rôle invalide.');
    }
    if (agenceIds?.length) {
      const nombre = await this.prisma.agence.count({ where: { id: { in: agenceIds }, pressingId } });
      if (nombre !== new Set(agenceIds).size) throw new BadRequestException('Agence invalide.');
    }
  }
}

/**
 * Simplifie la forme renvoyée : roles[], agences[] et menus (null = selon les
 * rôles) au lieu des tables de liaison ; aPhoto au lieu de la clé du fichier.
 */
function aplatir<
  T extends {
    utilisateursRoles: { role: unknown }[];
    utilisateursAgences: { agence: unknown }[];
    utilisateursMenus: { menuCode: string }[];
    photoCle: string | null;
    modifieLe: Date;
  },
>(u: T) {
  const { utilisateursRoles, utilisateursAgences, utilisateursMenus, photoCle, modifieLe, ...reste } = u;
  return {
    ...reste,
    roles: utilisateursRoles.map((ur) => ur.role),
    agences: utilisateursAgences.map((ua) => ua.agence),
    menus: utilisateursMenus.length ? utilisateursMenus.map((m) => m.menuCode) : null,
    aPhoto: !!photoCle,
    photoVersion: photoCle ? modifieLe.getTime() : null,
  };
}

@Controller('utilisateurs')
@Permissions(PERMISSIONS.UTILISATEURS_GERER.code)
export class UtilisateursController {
  constructor(private service: UtilisateursService) {}

  @Get()
  lister(@UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.lister(u);
  }

  @Post()
  async creer(@Body() dto: CreerUtilisateurDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    const cree = await this.service.creer(u, dto);
    return avecMessage(cree, `Utilisateur créé. Matricule de connexion : ${cree.matricule}`);
  }

  @Patch(':id')
  async modifier(@Param('id', ParseIntPipe) id: number, @Body() dto: ModifierUtilisateurDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.modifier(u, id, dto), 'Utilisateur modifié');
  }

  @Post(':id/mot-de-passe')
  @HttpCode(200)
  async reinitialiser(@Param('id', ParseIntPipe) id: number, @Body() dto: ReinitialiserMdpDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    await this.service.reinitialiserMotDePasse(u, id, dto.motDePasse);
    return avecMessage(null, 'Mot de passe réinitialisé. Il devra être changé à la prochaine connexion.');
  }
}

@Module({ controllers: [UtilisateursController], providers: [UtilisateursService] })
export class UtilisateursModule {}
