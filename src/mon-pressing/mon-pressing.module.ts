/**
 * =============================================================================
 * INFORMATIONS DU PRESSING CONNECTÉ — /api/mon-pressing (écran E14)
 * =============================================================================
 *   GET   /mon-pressing   coordonnées, paramètres et abonnement en cours
 *                         (forfait, prix par période, fonctionnalités incluses)
 *   PATCH /mon-pressing   modifier coordonnées, délais, ticket (en-tête, pied,
 *                         conditions générales), retrait partiel
 * Le statut, le code et le circuit de traitement (SIMPLE / COMPLET) du
 * pressing ne sont modifiables que par l'administrateur de la plateforme.
 * =============================================================================
 */
import { Body, Controller, Get, Module, Patch } from '@nestjs/common';
import { IsBoolean, IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { avecMessage } from '../common/reponse';
import { abonnementEnCours, abonnementsActifs, debutDuMois } from '../common/abonnement';
import { STATUT_COMMANDE } from '../common/constantes';
import { lireFonctionnalites } from '../common/fonctionnalites';
import { Permissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte } from '../auth/utilisateur-connecte';

export class ModifierMonPressingDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(160) nom?: string;
  @IsOptional() @IsString() @MaxLength(200) raisonSociale?: string;
  @IsOptional() @IsString() @MaxLength(30) telephone?: string;
  @IsOptional() @IsEmail({}, { message: 'Adresse e-mail invalide' }) email?: string;
  @IsOptional() @IsString() @MaxLength(300) adresse?: string;
  @IsOptional() @IsInt() @Min(1) @Max(720) delaiNormalHeures?: number;
  @IsOptional() @IsInt() @Min(1) @Max(720) delaiExpressHeures?: number;
  @IsOptional() @IsBoolean() retraitPartielAutorise?: boolean;
  @IsOptional() @IsString() @MaxLength(500) enteteTicket?: string;
  @IsOptional() @IsString() @MaxLength(500) piedTicket?: string;
  /** Conditions générales, en bas du ticket de dépôt */
  @IsOptional() @IsString() @MaxLength(1000) conditionsTicket?: string;
}

@Controller('mon-pressing')
export class MonPressingController {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  @Get()
  async lire(@UtilisateurCourant() u: UtilisateurConnecte) {
    const pressingId = exigerPressing(u);
    const pressing = await this.prisma.pressing.findUniqueOrThrow({ where: { id: pressingId } });
    const [enCours, abonnement, agences, utilisateurs, commandesDuMois] = await Promise.all([
      abonnementEnCours(this.prisma, pressingId),
      this.prisma.abonnement.findFirst({
        where: { pressingId },
        orderBy: { debutLe: 'desc' },
        include: { formule: { select: { libelle: true } } },
      }),
      this.prisma.agence.count({ where: { pressingId, actif: true } }),
      this.prisma.utilisateur.count({ where: { pressingId, actif: true } }),
      this.prisma.commande.count({ where: { pressingId, deposeLe: { gte: debutDuMois() }, statut: { not: STATUT_COMMANDE.CANCELLED } } }),
    ]);
    // Formule en cours avec les limites de l'abonnement (null = illimité)
    const formule = enCours
      ? {
          code: enCours.formule.code,
          libelle: enCours.formule.libelle,
          prixAbonnement: enCours.prixAbonnement,
          dureeMois: enCours.dureeMois,
          fonctionnalites: lireFonctionnalites(enCours.fonctionnalites),
          maxAgences: enCours.maxAgences,
          maxUtilisateurs: enCours.maxUtilisateurs,
          maxCommandesParMois: enCours.maxCommandesParMois,
        }
      : null;
    return {
      ...pressing, formule, dernierAbonnement: abonnement, utilisation: { agences, utilisateurs, commandesDuMois },
      abonnementsActifs: abonnementsActifs(),
    };
  }

  @Patch()
  @Permissions(PERMISSIONS.PARAMETRES_GERER.code)
  async modifier(@Body() dto: ModifierMonPressingDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    const pressingId = exigerPressing(u);
    const pressing = await this.prisma.pressing.update({ where: { id: pressingId }, data: dto });
    await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'Pressing', entiteId: pressingId, details: dto });
    return avecMessage(pressing, 'Paramètres enregistrés');
  }
}

@Module({ controllers: [MonPressingController] })
export class MonPressingModule {}
