/**
 * =============================================================================
 * AGENCES DU PRESSING — /api/agences (écran E14)
 * =============================================================================
 *   GET   /agences          liste des agences du pressing (actives et inactives)
 *   POST  /agences          créer une agence (limite de la formule d'abonnement)
 *   PATCH /agences/:id      modifier / activer / désactiver
 * Toutes les requêtes sont filtrées sur le pressing de l'utilisateur connecté.
 * =============================================================================
 */
import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { avecMessage } from '../common/reponse';
import { verifierLimiteAgences } from '../common/abonnement';
import { Permissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte } from '../auth/utilisateur-connecte';

export class CreerAgenceDto {
  @IsString()
  @Matches(/^[A-Za-z0-9]{2,10}$/, { message: "Le code de l'agence doit faire 2 à 10 lettres ou chiffres (ex. MAR)" })
  code!: string;

  @IsString()
  @IsNotEmpty({ message: "Le nom de l'agence est obligatoire" })
  @MaxLength(120)
  nom!: string;

  @IsOptional() @IsString() @MaxLength(300) adresse?: string;
  @IsOptional() @IsString() @MaxLength(30) telephone?: string;
  @IsOptional() @IsString() @MaxLength(1000) horaires?: string;
}

export class ModifierAgenceDto extends PartialType(CreerAgenceDto) {
  @IsOptional() @IsBoolean() actif?: boolean;
}

@Injectable()
export class AgencesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  lister(u: UtilisateurConnecte) {
    return this.prisma.agence.findMany({
      where: { pressingId: exigerPressing(u) },
      orderBy: [{ actif: 'desc' }, { nom: 'asc' }],
    });
  }

  async creer(u: UtilisateurConnecte, dto: CreerAgenceDto) {
    const pressingId = exigerPressing(u);
    await verifierLimiteAgences(this.prisma, pressingId);
    const agence = await this.prisma.agence.create({
      data: { ...dto, code: dto.code.toUpperCase(), pressingId },
    });
    await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'CREATION', entite: 'Agence', entiteId: String(agence.id), details: dto });
    return agence;
  }

  async modifier(u: UtilisateurConnecte, id: number, dto: ModifierAgenceDto) {
    const pressingId = exigerPressing(u);
    const existante = await this.prisma.agence.findFirst({ where: { id, pressingId } });
    if (!existante) throw new NotFoundException('Agence introuvable');
    if (dto.actif === true && !existante.actif) await verifierLimiteAgences(this.prisma, pressingId);

    const agence = await this.prisma.agence.update({
      where: { id },
      data: { ...dto, code: dto.code?.toUpperCase() },
    });
    await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'Agence', entiteId: String(id), details: dto });
    return agence;
  }
}

@Controller('agences')
@Permissions(PERMISSIONS.PARAMETRES_GERER.code)
export class AgencesController {
  constructor(private service: AgencesService) {}

  @Get()
  lister(@UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.lister(u);
  }

  @Post()
  async creer(@Body() dto: CreerAgenceDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.creer(u, dto), 'Agence créée');
  }

  @Patch(':id')
  async modifier(@Param('id', ParseIntPipe) id: number, @Body() dto: ModifierAgenceDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.modifier(u, id, dto), 'Agence modifiée');
  }
}

@Module({ controllers: [AgencesController], providers: [AgencesService] })
export class AgencesModule {}
