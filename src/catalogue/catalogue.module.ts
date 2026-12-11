/**
 * =============================================================================
 * CATALOGUE ET TARIFS — /api/catalogue (écran E11, cahier §5.4)
 * =============================================================================
 *   GET   /catalogue                    délais, types, prestations, tarifs en vigueur, suppléments
 *                                       (?tous=1 : y compris les éléments désactivés)
 *   POST  /catalogue/types              PATCH /catalogue/types/:id
 *   POST  /catalogue/prestations        PATCH /catalogue/prestations/:id
 *   PUT   /catalogue/tarifs             fixer (ou retirer) le prix d'un couple type + prestation
 *   GET   /catalogue/tarifs/historique  anciens prix d'un couple type + prestation
 *   POST  /catalogue/supplements        PATCH /catalogue/supplements/:id
 *
 * Historique des tarifs (RG-006) : un tarif n'est jamais modifié. Changer un
 * prix = clôturer le tarif en cours (valide_jusqu_au) et en créer un nouveau.
 * Les commandes gardent de toute façon le prix copié au moment du dépôt.
 * =============================================================================
 */
import {
  BadRequestException, Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Put, Query,
} from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, Max, MaxLength, Min, ValidateIf,
} from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { STATUTS_EN_PRODUCTION } from '../common/constantes';
import { avecMessage } from '../common/reponse';
import { EntierOptionnelPipe } from '../common/entier-optionnel.pipe';
import { Permissions, UneDesPermissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte } from '../auth/utilisateur-connecte';

const CATEGORIES = ['VETEMENT', 'LINGE_MAISON', 'AMEUBLEMENT', 'AUTRE'];

// ----------------------------------------------------------------------------- DTO

export class CreerTypeDto {
  @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(120) nom!: string;
  @IsOptional() @IsIn(CATEGORIES) categorie?: string;
  @IsOptional() @IsInt() @Min(0) ordre?: number;
}
export class ModifierTypeDto extends PartialType(CreerTypeDto) {
  @IsOptional() @IsBoolean() actif?: boolean;
}

export class CreerPrestationDto {
  @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(120) nom!: string;
  @IsOptional() @IsString() @MaxLength(300) description?: string;
  @IsOptional() @IsInt() @Min(1) @Max(24 * 30) dureeDefautHeures?: number;
  /** Étapes de production, dans l'ordre (codes du cahier §4.3) */
  @IsOptional() @IsIn(STATUTS_EN_PRODUCTION, { each: true, message: 'Étape de production inconnue' }) etapes?: string[];
}
export class ModifierPrestationDto extends PartialType(CreerPrestationDto) {
  @IsOptional() @IsBoolean() actif?: boolean;
}

export class FixerTarifDto {
  @IsInt() typeVetementId!: number;
  @IsInt() prestationId!: number;
  @IsOptional() @IsString() @MaxLength(60) variante?: string;
  /** null = retirer ce tarif (la combinaison n'est plus proposée) */
  @ValidateIf((_o, v) => v !== null)
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Prix invalide' }) @Min(0) @Max(10_000_000)
  prix!: number | null;
}

export class CreerSupplementDto {
  @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(120) nom!: string;
  @IsIn(['MONTANT', 'POURCENTAGE']) type!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive({ message: 'La valeur doit être positive' }) valeur!: number;
}
export class ModifierSupplementDto extends PartialType(CreerSupplementDto) {
  @IsOptional() @IsBoolean() actif?: boolean;
}

// ----------------------------------------------------------------------------- Service

@Injectable()
export class CatalogueService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  /** Catalogue complet. Sans « tous » : seulement ce qui peut être vendu. */
  async lire(u: UtilisateurConnecte, tous: boolean) {
    const pressingId = exigerPressing(u);
    const actif = tous ? undefined : true;
    const [pressing, types, prestations, tarifs, supplements] = await Promise.all([
      this.prisma.pressing.findUniqueOrThrow({ where: { id: pressingId }, select: { delaiNormalHeures: true, delaiExpressHeures: true, devise: true } }),
      this.prisma.typeVetement.findMany({ where: { pressingId, actif }, orderBy: [{ ordre: 'asc' }, { nom: 'asc' }] }),
      this.prisma.prestation.findMany({ where: { pressingId, actif }, orderBy: { nom: 'asc' } }),
      this.prisma.tarif.findMany({
        where: { pressingId, valideJusquAu: null },
        orderBy: [{ typeVetementId: 'asc' }, { prestationId: 'asc' }, { variante: 'asc' }],
      }),
      this.prisma.supplement.findMany({ where: { pressingId, actif }, orderBy: { nom: 'asc' } }),
    ]);
    return {
      /** Délais de traitement, pour proposer la date de retrait à la réception */
      delais: { normalHeures: pressing.delaiNormalHeures, expressHeures: pressing.delaiExpressHeures },
      devise: pressing.devise,
      types,
      prestations: prestations.map((p) => ({ ...p, etapes: p.circuit ? p.circuit.split(',') : [] })),
      tarifs,
      supplements,
    };
  }

  // --- Types de vêtements ---
  async creerType(u: UtilisateurConnecte, dto: CreerTypeDto) {
    const pressingId = exigerPressing(u);
    const type = await this.prisma.typeVetement.create({ data: { ...dto, nom: dto.nom.trim(), pressingId } });
    await this.journal(u, 'CREATION', 'TypeVetement', type.id, dto);
    return type;
  }

  async modifierType(u: UtilisateurConnecte, id: number, dto: ModifierTypeDto) {
    const pressingId = exigerPressing(u);
    await this.existe(this.prisma.typeVetement.findFirst({ where: { id, pressingId } }), 'Type de vêtement');
    const type = await this.prisma.typeVetement.update({ where: { id }, data: { ...dto, nom: dto.nom?.trim() } });
    await this.journal(u, 'MODIFICATION', 'TypeVetement', id, dto);
    return type;
  }

  // --- Prestations ---
  async creerPrestation(u: UtilisateurConnecte, dto: CreerPrestationDto) {
    const pressingId = exigerPressing(u);
    const { etapes, ...reste } = dto;
    const prestation = await this.prisma.prestation.create({
      data: { ...reste, nom: dto.nom.trim(), circuit: this.circuit(etapes), pressingId },
    });
    await this.journal(u, 'CREATION', 'Prestation', prestation.id, dto);
    return prestation;
  }

  async modifierPrestation(u: UtilisateurConnecte, id: number, dto: ModifierPrestationDto) {
    const pressingId = exigerPressing(u);
    await this.existe(this.prisma.prestation.findFirst({ where: { id, pressingId } }), 'Prestation');
    const { etapes, ...reste } = dto;
    const prestation = await this.prisma.prestation.update({
      where: { id },
      data: { ...reste, nom: dto.nom?.trim(), ...(etapes !== undefined ? { circuit: this.circuit(etapes) } : {}) },
    });
    await this.journal(u, 'MODIFICATION', 'Prestation', id, dto);
    return prestation;
  }

  /** Étapes dans l'ordre du circuit standard, sans doublon. */
  private circuit(etapes?: string[]) {
    if (!etapes || etapes.length === 0) return null;
    return STATUTS_EN_PRODUCTION.filter((e) => etapes.includes(e)).join(',');
  }

  // --- Tarifs ---
  async fixerTarif(u: UtilisateurConnecte, dto: FixerTarifDto) {
    const pressingId = exigerPressing(u);
    const [type, prestation] = await Promise.all([
      this.prisma.typeVetement.findFirst({ where: { id: dto.typeVetementId, pressingId } }),
      this.prisma.prestation.findFirst({ where: { id: dto.prestationId, pressingId } }),
    ]);
    if (!type || !prestation) throw new NotFoundException('Type de vêtement ou prestation introuvable');
    const variante = dto.variante?.trim() || null;

    const resultat = await this.prisma.$transaction(async (tx) => {
      const enCours = await tx.tarif.findFirst({
        where: { pressingId, typeVetementId: type.id, prestationId: prestation.id, variante, valideJusquAu: null },
      });
      if (enCours && dto.prix !== null && Number(enCours.prix) === dto.prix) return enCours; // aucun changement
      const maintenant = new Date();
      if (enCours) await tx.tarif.update({ where: { id: enCours.id }, data: { valideJusquAu: maintenant } });
      if (dto.prix === null) return null;
      return tx.tarif.create({
        data: { pressingId, typeVetementId: type.id, prestationId: prestation.id, variante, prix: dto.prix, valideDu: maintenant },
      });
    });
    await this.journal(u, dto.prix === null ? 'SUPPRESSION' : 'MODIFICATION', 'Tarif', resultat?.id ?? null, {
      type: type.nom, prestation: prestation.nom, variante, prix: dto.prix,
    });
    return resultat;
  }

  async historiqueTarifs(u: UtilisateurConnecte, typeVetementId?: number, prestationId?: number) {
    const pressingId = exigerPressing(u);
    return this.prisma.tarif.findMany({
      where: { pressingId, typeVetementId, prestationId },
      orderBy: [{ valideDu: 'desc' }, { id: 'desc' }],
      take: 200,
      include: { typeVetement: { select: { nom: true } }, prestation: { select: { nom: true } } },
    });
  }

  // --- Suppléments ---
  async creerSupplement(u: UtilisateurConnecte, dto: CreerSupplementDto) {
    const pressingId = exigerPressing(u);
    this.verifierPourcentage(dto.type, dto.valeur);
    const supplement = await this.prisma.supplement.create({ data: { ...dto, nom: dto.nom.trim(), pressingId } });
    await this.journal(u, 'CREATION', 'Supplement', supplement.id, dto);
    return supplement;
  }

  async modifierSupplement(u: UtilisateurConnecte, id: number, dto: ModifierSupplementDto) {
    const pressingId = exigerPressing(u);
    const existant = await this.existe(this.prisma.supplement.findFirst({ where: { id, pressingId } }), 'Supplément');
    this.verifierPourcentage(dto.type ?? existant.type, dto.valeur ?? Number(existant.valeur));
    const supplement = await this.prisma.supplement.update({ where: { id }, data: { ...dto, nom: dto.nom?.trim() } });
    await this.journal(u, 'MODIFICATION', 'Supplement', id, dto);
    return supplement;
  }

  private verifierPourcentage(type: string, valeur: number) {
    if (type === 'POURCENTAGE' && valeur > 100) throw new BadRequestException('Un pourcentage ne peut pas dépasser 100 %');
  }

  // --- Outils ---
  private async existe<T>(recherche: Promise<T | null>, libelle: string): Promise<T> {
    const objet = await recherche;
    if (!objet) throw new NotFoundException(`${libelle} introuvable`);
    return objet;
  }

  private journal(u: UtilisateurConnecte, action: string, entite: string, entiteId: number | null, details: unknown) {
    return this.audit.enregistrer({ pressingId: u.pressingId, utilisateurId: u.id, action, entite, entiteId, details });
  }
}

// ----------------------------------------------------------------------------- Contrôleur

@Controller('catalogue')
@Permissions(PERMISSIONS.CATALOGUE_GERER.code)
export class CatalogueController {
  constructor(private service: CatalogueService) {}

  /** Lecture : écran Catalogue, mais aussi la réception (nouvelle commande). */
  @Get()
  @Permissions()
  @UneDesPermissions(PERMISSIONS.CATALOGUE_VOIR.code, PERMISSIONS.COMMANDES_CREER.code)
  lire(@UtilisateurCourant() u: UtilisateurConnecte, @Query('tous') tous?: string) {
    return this.service.lire(u, tous === '1' || tous === 'true');
  }

  @Post('types')
  async creerType(@Body() dto: CreerTypeDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.creerType(u, dto), 'Type de vêtement ajouté');
  }

  @Patch('types/:id')
  async modifierType(@Param('id', ParseIntPipe) id: number, @Body() dto: ModifierTypeDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.modifierType(u, id, dto), 'Type de vêtement modifié');
  }

  @Post('prestations')
  async creerPrestation(@Body() dto: CreerPrestationDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.creerPrestation(u, dto), 'Prestation ajoutée');
  }

  @Patch('prestations/:id')
  async modifierPrestation(
    @Param('id', ParseIntPipe) id: number, @Body() dto: ModifierPrestationDto, @UtilisateurCourant() u: UtilisateurConnecte,
  ) {
    return avecMessage(await this.service.modifierPrestation(u, id, dto), 'Prestation modifiée');
  }

  @Put('tarifs')
  async fixerTarif(@Body() dto: FixerTarifDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    const tarif = await this.service.fixerTarif(u, dto);
    return avecMessage(tarif, dto.prix === null ? 'Tarif retiré' : 'Tarif enregistré');
  }

  @Get('tarifs/historique')
  @Permissions(PERMISSIONS.CATALOGUE_VOIR.code)
  historique(
    @UtilisateurCourant() u: UtilisateurConnecte,
    @Query('typeVetementId', EntierOptionnelPipe) typeVetementId?: number,
    @Query('prestationId', EntierOptionnelPipe) prestationId?: number,
  ) {
    return this.service.historiqueTarifs(u, typeVetementId, prestationId);
  }

  @Post('supplements')
  async creerSupplement(@Body() dto: CreerSupplementDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.creerSupplement(u, dto), 'Supplément ajouté');
  }

  @Patch('supplements/:id')
  async modifierSupplement(
    @Param('id', ParseIntPipe) id: number, @Body() dto: ModifierSupplementDto, @UtilisateurCourant() u: UtilisateurConnecte,
  ) {
    return avecMessage(await this.service.modifierSupplement(u, id, dto), 'Supplément modifié');
  }
}

@Module({ controllers: [CatalogueController], providers: [CatalogueService] })
export class CatalogueModule {}
