/**
 * =============================================================================
 * ADMINISTRATION DE LA PLATEFORME (éditeur SaaS) — /api/admin/... (écran E15)
 * =============================================================================
 *   GET   /admin/pressings                    liste des pressings + abonnement en cours
 *   POST  /admin/pressings                    créer un pressing avec son circuit, sa
 *                                             1re agence, son gérant et (si les
 *                                             abonnements sont actifs) son abonnement
 *   PATCH /admin/pressings/:id                modifier les informations, le circuit et l'imprimante
 *   POST  /admin/pressings/:id/suspendre      suspendre (motif obligatoire)
 *   POST  /admin/pressings/:id/reactiver      réactiver
 *   POST  /admin/pressings/:id/abonnements    nouvel abonnement (renouvellement, changement de forfait)
 *
 * Frais d'acquisition (offre commerciale) : facturés avec le 1er abonnement
 * du pressing, 0 pour un renouvellement ; l'administrateur peut saisir un
 * autre montant (offre de lancement, différence lors d'un changement de forfait).
 *   POST  /admin/pressings/:id/essai          prolonger la période d'essai (nouvelle date de fin)
 *   POST  /admin/pressings/:id/fin-essai      passer en client (fin de la période d'essai)
 *   (formules d'abonnement : voir formules/formules.module.ts)
 *
 * Réservé aux administrateurs de la plateforme. Toutes les actions sont
 * tracées dans le journal d'audit (cahier §5.1).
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
import type { FormuleAbonnement } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDateString, IsEmail, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { MODE_CIRCUIT, STATUT_ABONNEMENT, TYPE_IMPRIMANTE, STATUT_COMMANDE, STATUT_PRESSING } from '../common/constantes';
import { abonnementsActifs, conditionsFormule, debutDuMois } from '../common/abonnement';
import { avecMessage } from '../common/reponse';
import { avecFonctionnalites } from '../common/fonctionnalites';
import { prochainMatricule } from '../common/matricule';
import { MESSAGE_MOT_DE_PASSE, REGLE_MOT_DE_PASSE } from '../auth/auth.dto';
import { Permissions, UtilisateurCourant } from '../auth/decorateurs';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';

/** Frais d'acquisition saisis par l'administrateur (absent = règle par défaut). */
const FRAIS_MESSAGE = { message: "Frais d'acquisition invalides" };

class AgenceInitialeDto {
  @IsString() @Matches(/^[A-Za-z0-9]{2,10}$/, { message: "Code d'agence : 2 à 10 lettres ou chiffres" }) code!: string;
  @IsString() @IsNotEmpty({ message: "Le nom de l'agence est obligatoire" }) @MaxLength(120) nom!: string;
  @IsOptional() @IsString() @MaxLength(300) adresse?: string;
  @IsOptional() @IsString() @MaxLength(30) telephone?: string;
}

class GerantInitialDto {
  @IsString() @IsNotEmpty({ message: 'Le nom du gérant est obligatoire' }) @MaxLength(80) nom!: string;
  @IsOptional() @IsString() @MaxLength(120) prenoms?: string;
  @IsOptional() @IsString() @MaxLength(30) telephone?: string;
  @IsOptional() @IsEmail({}, { message: 'E-mail du gérant invalide' }) email?: string;
  @IsString() @Matches(REGLE_MOT_DE_PASSE, { message: MESSAGE_MOT_DE_PASSE }) motDePasse!: string;
}

class InfosPressingDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(160) nom?: string;
  @IsOptional() @IsString() @MaxLength(200) raisonSociale?: string;
  @IsOptional() @IsString() @MaxLength(30) telephone?: string;
  @IsOptional() @IsEmail({}, { message: 'Adresse e-mail invalide' }) email?: string;
  @IsOptional() @IsString() @MaxLength(300) adresse?: string;
  /** Circuit de traitement : SIMPLE (dépôt → retrait) ou COMPLET (avec atelier). Choisi par l'administrateur. */
  @IsOptional() @IsIn(Object.values(MODE_CIRCUIT), { message: 'Circuit inconnu' }) modeCircuit?: string;
  /** Imprimante des reçus : THERMIQUE ou A4. Choisie par l'administrateur. */
  @IsOptional() @IsIn(Object.values(TYPE_IMPRIMANTE), { message: "Type d'imprimante inconnu" }) typeImprimante?: string;
}

export class CreerPressingDto extends InfosPressingDto {
  @IsString()
  @Matches(/^[A-Za-z]{2,6}$/, { message: 'Le code du pressing doit faire 2 à 6 lettres (ex. PSC)' })
  code!: string;

  @IsString() @IsNotEmpty({ message: 'Le nom du pressing est obligatoire' }) @MaxLength(160) declare nom: string;

  /** Obligatoire seulement si les abonnements sont actifs */
  @IsOptional() @IsInt({ message: "Choisissez une formule d'abonnement" }) formuleId?: number;
  @IsOptional() @IsDateString() finAbonnementLe?: string;
  /** Absent = frais d'acquisition de la formule */
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }, FRAIS_MESSAGE) @Min(0, FRAIS_MESSAGE) @Max(100_000_000) fraisAcquisition?: number;

  /** Fin de la période d'essai (absent = pas d'essai). Voir common/essai.ts */
  @IsOptional() @IsDateString({}, { message: "Date de fin d'essai invalide" }) finEssaiLe?: string;

  @ValidateNested() @Type(() => AgenceInitialeDto) agence!: AgenceInitialeDto;
  @ValidateNested() @Type(() => GerantInitialDto) gerant!: GerantInitialDto;
}

export class MotifDto {
  @IsString() @IsNotEmpty({ message: 'Le motif est obligatoire' }) @MaxLength(300) motif!: string;
}

export class ProlongerEssaiDto {
  @IsDateString({}, { message: "Date de fin d'essai invalide" }) finEssaiLe!: string;
}

export class NouvelAbonnementDto {
  @IsInt({ message: 'Formule invalide' }) formuleId!: number;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }, FRAIS_MESSAGE) @Min(0, FRAIS_MESSAGE) @Max(100_000_000) fraisAcquisition?: number;
  @IsDateString() debutLe!: string;
  @IsOptional() @IsDateString() finLe?: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

@Injectable()
export class PressingsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async lister() {
    const maintenant = new Date();
    const commandesDuMois = await this.prisma.commande.groupBy({
      by: ['pressingId'],
      where: { deposeLe: { gte: debutDuMois(maintenant) }, statut: { not: STATUT_COMMANDE.CANCELLED } },
      _count: true,
    });
    const parPressing = new Map(commandesDuMois.map((c) => [c.pressingId, c._count]));
    const pressings = await this.prisma.pressing.findMany({
      orderBy: { nom: 'asc' },
      include: {
        // Comptés comme les limites de la formule : agences et utilisateurs actifs
        _count: { select: { agences: { where: { actif: true } }, utilisateurs: { where: { actif: true } }, commandes: true } },
        abonnements: { orderBy: { debutLe: 'desc' }, take: 1, include: { formule: { select: { code: true, libelle: true } } } },
      },
    });
    return pressings.map(({ abonnements, _count, ...p }) => {
      const abonnement = abonnements[0] ?? null;
      const abonnementValide =
        !!abonnement &&
        abonnement.statut === STATUT_ABONNEMENT.ACTIF &&
        abonnement.debutLe <= maintenant &&
        (!abonnement.finLe || abonnement.finLe >= maintenant);
      return {
        ...p,
        nombres: { ..._count, commandesDuMois: parPressing.get(p.id) ?? 0 },
        abonnement: abonnement && avecFonctionnalites(abonnement),
        abonnementValide,
      };
    });
  }

  async creer(admin: UtilisateurConnecte, dto: CreerPressingDto) {
    // Abonnements en veille : pas de formule ni d'abonnement à la création
    let formule: FormuleAbonnement | null = null;
    const finEssaiLe = dto.finEssaiLe ? new Date(dto.finEssaiLe) : null;
    if (finEssaiLe && finEssaiLe <= new Date()) {
      throw new BadRequestException("La fin de la période d'essai doit être dans le futur");
    }
    if (abonnementsActifs()) {
      if (!dto.formuleId) throw new BadRequestException("Choisissez une formule d'abonnement");
      formule = await this.prisma.formuleAbonnement.findFirst({ where: { id: dto.formuleId, actif: true } });
      if (!formule) throw new BadRequestException("Formule d'abonnement invalide");
    }

    const resultat = await this.prisma.$transaction(async (tx) => {
      const pressing = await tx.pressing.create({
        data: {
          code: dto.code.toUpperCase(),
          nom: dto.nom,
          raisonSociale: dto.raisonSociale,
          telephone: dto.telephone,
          email: dto.email,
          adresse: dto.adresse,
          modeCircuit: dto.modeCircuit ?? MODE_CIRCUIT.SIMPLE,
          typeImprimante: dto.typeImprimante ?? TYPE_IMPRIMANTE.THERMIQUE,
          finEssaiLe,
        },
      });
      const agence = await tx.agence.create({
        data: { ...dto.agence, code: dto.agence.code.toUpperCase(), pressingId: pressing.id },
      });
      const roleGerant = await tx.role.findFirstOrThrow({ where: { pressingId: null, code: 'GERANT' } });
      const matricule = await prochainMatricule(tx, pressing.id);
      const gerant = await tx.utilisateur.create({
        data: {
          pressingId: pressing.id,
          matricule,
          nom: dto.gerant.nom,
          prenoms: dto.gerant.prenoms,
          telephone: dto.gerant.telephone,
          email: dto.gerant.email,
          motDePasseHash: await bcrypt.hash(dto.gerant.motDePasse, 10),
          doitChangerMdp: true,
          remiseMaxPct: 100,
          utilisateursRoles: { create: { roleId: roleGerant.id, pressingId: pressing.id } },
        },
        select: { id: true, matricule: true },
      });
      if (formule) await tx.abonnement.create({
        data: {
          pressingId: pressing.id,
          formuleId: formule.id,
          ...conditionsFormule(formule),
          fraisAcquisition: dto.fraisAcquisition ?? formule.fraisAcquisition,
          debutLe: new Date(),
          finLe: dto.finAbonnementLe ? new Date(dto.finAbonnementLe) : null,
        },
      });
      return { pressing, agence, gerant };
    });

    await this.audit.enregistrer({
      pressingId: resultat.pressing.id,
      utilisateurId: admin.id,
      action: 'CREATION_PRESSING',
      entite: 'Pressing',
      entiteId: String(resultat.pressing.id),
      details: { code: resultat.pressing.code, circuit: resultat.pressing.modeCircuit, imprimante: resultat.pressing.typeImprimante, formule: formule?.code, gerant: resultat.gerant.matricule, finEssaiLe: dto.finEssaiLe },
    });
    return resultat;
  }

  async modifier(admin: UtilisateurConnecte, id: number, dto: InfosPressingDto) {
    await this.trouver(id);
    const pressing = await this.prisma.pressing.update({ where: { id }, data: dto });
    await this.audit.enregistrer({ pressingId: id, utilisateurId: admin.id, action: 'MODIFICATION', entite: 'Pressing', entiteId: String(id), details: dto });
    return pressing;
  }

  async changerStatut(admin: UtilisateurConnecte, id: number, statut: string, motif?: string) {
    const pressing = await this.trouver(id);
    if (pressing.statut === statut) return pressing;
    const modifie = await this.prisma.pressing.update({ where: { id }, data: { statut } });
    await this.audit.enregistrer({
      pressingId: id,
      utilisateurId: admin.id,
      action: statut === STATUT_PRESSING.SUSPENDU ? 'SUSPENSION' : 'REACTIVATION',
      entite: 'Pressing',
      entiteId: String(id),
      details: { ancienStatut: pressing.statut, motif },
    });
    return modifie;
  }

  /** Nouvelle date de fin d'essai (rouvre l'accès si l'essai avait expiré). */
  async prolongerEssai(admin: UtilisateurConnecte, id: number, dto: ProlongerEssaiDto) {
    const pressing = await this.trouver(id);
    const finEssaiLe = new Date(dto.finEssaiLe);
    if (finEssaiLe <= new Date()) throw new BadRequestException("La fin de la période d'essai doit être dans le futur");
    const modifie = await this.prisma.pressing.update({ where: { id }, data: { finEssaiLe } });
    await this.audit.enregistrer({
      pressingId: id,
      utilisateurId: admin.id,
      action: 'ESSAI_PROLONGE',
      entite: 'Pressing',
      entiteId: String(id),
      details: { ancienneFin: pressing.finEssaiLe, nouvelleFin: finEssaiLe },
    });
    return modifie;
  }

  /** Fin de l'essai : le pressing devient client, sans limite de date. */
  async terminerEssai(admin: UtilisateurConnecte, id: number) {
    const pressing = await this.trouver(id);
    if (!pressing.finEssaiLe) return pressing;
    const modifie = await this.prisma.pressing.update({ where: { id }, data: { finEssaiLe: null } });
    await this.audit.enregistrer({
      pressingId: id,
      utilisateurId: admin.id,
      action: 'ESSAI_CONVERTI',
      entite: 'Pressing',
      entiteId: String(id),
      details: { ancienneFin: pressing.finEssaiLe },
    });
    return modifie;
  }

  async ajouterAbonnement(admin: UtilisateurConnecte, id: number, dto: NouvelAbonnementDto) {
    await this.trouver(id);
    const formule = await this.prisma.formuleAbonnement.findFirst({ where: { id: dto.formuleId, actif: true } });
    // 1er abonnement : frais d'acquisition de la formule ; renouvellement : aucun
    const dejaAbonne = (await this.prisma.abonnement.count({ where: { pressingId: id } })) > 0;
    if (!formule) throw new BadRequestException("Formule d'abonnement invalide ou désactivée");
    const debutLe = new Date(dto.debutLe);
    const finLe = dto.finLe ? new Date(dto.finLe) : null;
    if (finLe && finLe <= debutLe) throw new BadRequestException('La date de fin doit être après la date de début');

    const abonnement = await this.prisma.$transaction(async (tx) => {
      // L'abonnement précédent encore actif est clôturé
      await tx.abonnement.updateMany({
        where: { pressingId: id, statut: STATUT_ABONNEMENT.ACTIF },
        data: { statut: STATUT_ABONNEMENT.EXPIRE },
      });
      return tx.abonnement.create({
        // Prix et limites de la formule copiés dans l'abonnement (voir common/abonnement.ts)
        data: {
          pressingId: id, formuleId: formule.id, ...conditionsFormule(formule),
          fraisAcquisition: dto.fraisAcquisition ?? (dejaAbonne ? 0 : formule.fraisAcquisition),
          debutLe, finLe, notes: dto.notes,
        },
        include: { formule: { select: { code: true, libelle: true } } },
      });
    });
    await this.audit.enregistrer({ pressingId: id, utilisateurId: admin.id, action: 'NOUVEL_ABONNEMENT', entite: 'Abonnement', entiteId: String(abonnement.id), details: dto });
    return avecFonctionnalites(abonnement);
  }

  private async trouver(id: number) {
    const pressing = await this.prisma.pressing.findUnique({ where: { id } });
    if (!pressing) throw new NotFoundException('Pressing introuvable');
    return pressing;
  }
}

@Controller('admin')
@Permissions(PERMISSIONS.PLATEFORME_PRESSINGS.code)
export class PressingsController {
  constructor(
    private service: PressingsService,
    private prisma: PrismaService,
  ) {}

  @Get('pressings')
  lister() {
    return this.service.lister();
  }

  @Post('pressings')
  async creer(@Body() dto: CreerPressingDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    const r = await this.service.creer(u, dto);
    return avecMessage(r, `Pressing créé. Matricule du gérant : ${r.gerant.matricule}`);
  }

  @Patch('pressings/:id')
  async modifier(@Param('id', ParseIntPipe) id: number, @Body() dto: InfosPressingDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.modifier(u, id, dto), 'Pressing modifié');
  }

  @Post('pressings/:id/suspendre')
  @HttpCode(200)
  async suspendre(@Param('id', ParseIntPipe) id: number, @Body() dto: MotifDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.changerStatut(u, id, STATUT_PRESSING.SUSPENDU, dto.motif), 'Pressing suspendu');
  }

  @Post('pressings/:id/reactiver')
  @HttpCode(200)
  async reactiver(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.changerStatut(u, id, STATUT_PRESSING.ACTIF), 'Pressing réactivé');
  }

  @Post('pressings/:id/essai')
  @HttpCode(200)
  async prolongerEssai(@Param('id', ParseIntPipe) id: number, @Body() dto: ProlongerEssaiDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.prolongerEssai(u, id, dto), "Période d'essai prolongée");
  }

  @Post('pressings/:id/fin-essai')
  @HttpCode(200)
  async terminerEssai(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.terminerEssai(u, id), 'Pressing passé en client');
  }

  @Post('pressings/:id/abonnements')
  @Permissions(PERMISSIONS.PLATEFORME_ABONNEMENTS.code)
  async abonnement(@Param('id', ParseIntPipe) id: number, @Body() dto: NouvelAbonnementDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.ajouterAbonnement(u, id, dto), 'Abonnement enregistré');
  }
}

@Module({ controllers: [PressingsController], providers: [PressingsService] })
export class PressingsModule {}
