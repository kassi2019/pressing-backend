/**
 * =============================================================================
 * CLIENTS — /api/clients (écran E12, cahier §5.3)
 * =============================================================================
 *   GET   /clients?recherche=...   recherche par téléphone (chiffres) ou par nom
 *   GET   /clients/:id             fiche : commandes, solde dû, réclamations
 *   POST  /clients                 créer (doublon probable sur le téléphone → 409)
 *   PATCH /clients/:id             modifier, archiver
 *
 * Pas de compte client (décision du cahier) : la fiche est créée par le
 * personnel. Doublon : si le téléphone est déjà connu, la création est refusée
 * avec la fiche existante ; l'écran peut alors confirmer avec ignorerDoublon.
 * =============================================================================
 */
import {
  BadRequestException, Body, ConflictException, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch,
  Post, Query,
} from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { STATUT_COMMANDE } from '../common/constantes';
import { avecMessage } from '../common/reponse';
import { normaliserTelephone } from '../common/telephone';
import { Permissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte } from '../auth/utilisateur-connecte';

export class CreerClientDto {
  @IsString() @IsNotEmpty({ message: 'Le nom du client est obligatoire' }) @MaxLength(160) nomComplet!: string;
  @IsString() @IsNotEmpty({ message: 'Le téléphone est obligatoire' }) @MaxLength(30) telephone!: string;
  @IsOptional() @IsEmail({}, { message: 'Adresse e-mail invalide' }) @MaxLength(180) email?: string;
  @IsOptional() @IsString() @MaxLength(300) adresse?: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
  /** Créer malgré un client existant avec le même téléphone */
  @IsOptional() @IsBoolean() ignorerDoublon?: boolean;
}

export class ModifierClientDto extends PartialType(CreerClientDto) {
  @IsOptional() @IsBoolean() archive?: boolean;
}

const CHAMPS_LISTE = { id: true, nomComplet: true, telephone: true, email: true, adresse: true, notes: true, archive: true, creeLe: true };

@Injectable()
export class ClientsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async rechercher(u: UtilisateurConnecte, recherche = '', archives = false) {
    const pressingId = exigerPressing(u);
    const texte = recherche.trim();
    const chiffres = normaliserTelephone(texte);
    const where: Prisma.ClientWhereInput = { pressingId, ...(archives ? {} : { archive: false }) };
    if (texte) {
      // Assez de chiffres : recherche par téléphone ; sinon par nom
      where.OR = chiffres.length >= 3 && /^[\d\s+().-]+$/.test(texte)
        ? [{ telephone: { contains: chiffres } }]
        : [{ nomComplet: { contains: texte } }, ...(chiffres.length >= 3 ? [{ telephone: { contains: chiffres } }] : [])];
    }
    const clients = await this.prisma.client.findMany({
      where,
      orderBy: texte ? [{ nomComplet: 'asc' }] : [{ creeLe: 'desc' }],
      take: 50,
      select: CHAMPS_LISTE,
    });
    // Nombre de commandes et solde restant dû de chaque client
    const totaux = await this.prisma.commande.groupBy({
      by: ['clientId'],
      where: { pressingId, clientId: { in: clients.map((c) => c.id) }, statut: { not: STATUT_COMMANDE.CANCELLED } },
      _count: true,
      _sum: { solde: true },
    });
    const parClient = new Map(totaux.map((t) => [t.clientId, t]));
    return clients.map((c) => ({
      ...c,
      nbCommandes: parClient.get(c.id)?._count ?? 0,
      soldeDu: Number(parClient.get(c.id)?._sum.solde ?? 0),
    }));
  }

  async fiche(u: UtilisateurConnecte, id: number) {
    const pressingId = exigerPressing(u);
    const client = await this.prisma.client.findFirst({ where: { id, pressingId }, select: CHAMPS_LISTE });
    if (!client) throw new NotFoundException('Client introuvable');
    const [commandes, reclamations] = await Promise.all([
      this.prisma.commande.findMany({
        where: { pressingId, clientId: id },
        orderBy: { deposeLe: 'desc' },
        take: 100,
        select: {
          id: true, numero: true, deposeLe: true, retraitPrevuLe: true, statut: true, priorite: true,
          montantTotal: true, montantPaye: true, solde: true,
          agence: { select: { nom: true } },
          _count: { select: { vetements: true } },
        },
      }),
      this.prisma.reclamation.findMany({
        where: { pressingId, commande: { clientId: id, agenceId: { in: u.agenceIds } } },
        orderBy: { creeLe: 'desc' },
        take: 50,
        select: { id: true, type: true, statut: true, creeLe: true, description: true, commande: { select: { id: true, numero: true } } },
      }),
    ]);
    const actives = commandes.filter((c) => c.statut !== STATUT_COMMANDE.CANCELLED);
    return {
      ...client,
      commandes,
      nbReclamations: reclamations.length,
      reclamations: u.permissions.includes(PERMISSIONS.RECLAMATIONS_VOIR.code) ? reclamations : [],
      soldeDu: actives.reduce((s, c) => s + Number(c.solde), 0),
      totalDepense: actives.reduce((s, c) => s + Number(c.montantPaye), 0),
    };
  }

  async creer(u: UtilisateurConnecte, dto: CreerClientDto) {
    const pressingId = exigerPressing(u);
    const { ignorerDoublon, ...donnees } = dto;
    const telephone = this.telephoneValide(dto.telephone);

    if (!ignorerDoublon) {
      const existant = await this.prisma.client.findFirst({ where: { pressingId, telephone }, select: CHAMPS_LISTE });
      if (existant) {
        throw new ConflictException({
          message: `Un client existe déjà avec ce numéro : ${existant.nomComplet}.`,
          donnees: { doublon: existant },
        });
      }
    }
    const client = await this.prisma.client.create({
      data: { ...donnees, nomComplet: dto.nomComplet.trim(), telephone, email: dto.email?.trim() || null, pressingId },
      select: CHAMPS_LISTE,
    });
    await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'CREATION', entite: 'Client', entiteId: client.id });
    return client;
  }

  async modifier(u: UtilisateurConnecte, id: number, dto: ModifierClientDto) {
    const pressingId = exigerPressing(u);
    const existant = await this.prisma.client.findFirst({ where: { id, pressingId } });
    if (!existant) throw new NotFoundException('Client introuvable');
    const { ignorerDoublon, ...donnees } = dto;
    const telephone = dto.telephone !== undefined ? this.telephoneValide(dto.telephone) : undefined;

    if (telephone && telephone !== existant.telephone && !ignorerDoublon) {
      const autre = await this.prisma.client.findFirst({ where: { pressingId, telephone, id: { not: id } }, select: CHAMPS_LISTE });
      if (autre) {
        throw new ConflictException({ message: `Ce numéro est déjà celui de ${autre.nomComplet}.`, donnees: { doublon: autre } });
      }
    }
    const client = await this.prisma.client.update({
      where: { id },
      data: { ...donnees, nomComplet: dto.nomComplet?.trim(), telephone, email: dto.email === undefined ? undefined : dto.email.trim() || null },
      select: CHAMPS_LISTE,
    });
    // Le journal ne garde que les champs modifiés, sans les valeurs personnelles
    await this.audit.enregistrer({
      pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'Client', entiteId: id, details: { champs: Object.keys(donnees) },
    });
    return client;
  }

  private telephoneValide(saisie: string) {
    const telephone = normaliserTelephone(saisie);
    if (telephone.length < 8 || telephone.length > 15) {
      throw new BadRequestException('Numéro de téléphone invalide (8 à 15 chiffres)');
    }
    return telephone;
  }
}

@Controller('clients')
export class ClientsController {
  constructor(private service: ClientsService) {}

  @Get()
  @Permissions(PERMISSIONS.CLIENTS_VOIR.code)
  rechercher(@UtilisateurCourant() u: UtilisateurConnecte, @Query('recherche') recherche?: string, @Query('archives') archives?: string) {
    return this.service.rechercher(u, recherche, archives === '1');
  }

  @Get(':id')
  @Permissions(PERMISSIONS.CLIENTS_VOIR.code)
  fiche(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.fiche(u, id);
  }

  @Post()
  @Permissions(PERMISSIONS.CLIENTS_GERER.code)
  async creer(@Body() dto: CreerClientDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.creer(u, dto), 'Client enregistré');
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.CLIENTS_GERER.code)
  async modifier(@Param('id', ParseIntPipe) id: number, @Body() dto: ModifierClientDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.modifier(u, id, dto), 'Fiche client modifiée');
  }
}

@Module({ controllers: [ClientsController], providers: [ClientsService] })
export class ClientsModule {}
