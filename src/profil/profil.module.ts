/**
 * =============================================================================
 * MON PROFIL — /api/profil
 * =============================================================================
 *   PATCH  /profil                 modifier son nom, prénoms, téléphone, e-mail
 *   POST   /profil/photo           ajouter / remplacer sa photo de profil
 *   DELETE /profil/photo           retirer sa photo (retour aux initiales)
 *   GET    /profil/photo/:id       photo de profil d'un utilisateur du même pressing
 *
 * Chaque utilisateur connecté gère SON profil : aucune permission requise.
 * Le matricule, les rôles, agences et menus restent gérés par le gérant
 * (écran Utilisateurs).
 *
 * La photo est stockée dans le stockage PRIVÉ des photos (STOCKAGE_DOSSIER),
 * sous « profils/ » : elle n'est servie qu'aux utilisateurs connectés du même
 * pressing. Le navigateur la réduit à 512 px avant l'envoi.
 * =============================================================================
 */
import {
  Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post,
  UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { avecMessage } from '../common/reponse';
import { FichierRecu, PhotosService, recevoirPhoto } from '../photos/photos.module';
import { AutoriseSiSuspendu, UtilisateurCourant } from '../auth/decorateurs';
import { chargerUtilisateurConnecte, UtilisateurConnecte } from '../auth/utilisateur-connecte';

export class ModifierProfilDto {
  @IsOptional() @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) @MaxLength(80) nom?: string;
  @IsOptional() @IsString() @MaxLength(120) prenoms?: string;
  @IsOptional() @IsString() @MaxLength(30) telephone?: string;
  @IsOptional() @IsEmail({}, { message: 'Adresse e-mail invalide' }) @MaxLength(180) email?: string;
}

/** Chaîne vide → NULL ; absent → inchangé. */
const ouNull = (v: string | undefined) => (v === undefined ? undefined : v.trim() || null);

@Injectable()
export class ProfilService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private photos: PhotosService,
  ) {}

  async modifier(u: UtilisateurConnecte, dto: ModifierProfilDto) {
    await this.prisma.utilisateur.update({
      where: { id: u.id },
      data: {
        nom: dto.nom?.trim() || undefined,
        prenoms: ouNull(dto.prenoms),
        telephone: ouNull(dto.telephone),
        email: ouNull(dto.email),
      },
    });
    await this.audit.enregistrer({
      pressingId: u.pressingId, utilisateurId: u.id, action: 'MODIFICATION_PROFIL', entite: 'Utilisateur', entiteId: String(u.id),
      details: { ...dto },
    });
    return chargerUtilisateurConnecte(this.prisma, u.id);
  }

  async changerPhoto(u: UtilisateurConnecte, fichier: FichierRecu | undefined) {
    const dossier = u.pressingId ? `p${u.pressingId}/profils` : 'plateforme/profils';
    const { cle } = await this.photos.ecrireImage(dossier, fichier);
    const avant = await this.prisma.utilisateur.findUniqueOrThrow({ where: { id: u.id }, select: { photoCle: true } });
    await this.prisma.utilisateur.update({ where: { id: u.id }, data: { photoCle: cle } });
    if (avant.photoCle) await this.photos.supprimerFichier(avant.photoCle);
    await this.audit.enregistrer({ pressingId: u.pressingId, utilisateurId: u.id, action: 'PHOTO_PROFIL', entite: 'Utilisateur', entiteId: String(u.id) });
    return chargerUtilisateurConnecte(this.prisma, u.id);
  }

  async retirerPhoto(u: UtilisateurConnecte) {
    const avant = await this.prisma.utilisateur.findUniqueOrThrow({ where: { id: u.id }, select: { photoCle: true } });
    if (avant.photoCle) {
      await this.prisma.utilisateur.update({ where: { id: u.id }, data: { photoCle: null } });
      await this.photos.supprimerFichier(avant.photoCle);
    }
    return chargerUtilisateurConnecte(this.prisma, u.id);
  }

  /** Photo d'un utilisateur : soi-même, ou un membre du même pressing. */
  async lirePhoto(u: UtilisateurConnecte, id: number) {
    const cible = await this.prisma.utilisateur.findFirst({
      where: id === u.id ? { id } : { id, pressingId: u.pressingId ?? -1 },
      select: { photoCle: true },
    });
    if (!cible?.photoCle) throw new NotFoundException('Pas de photo de profil');
    return this.photos.fluxImage(cible.photoCle, `profil-${id}`);
  }
}

@Controller('profil')
@AutoriseSiSuspendu() // gérer son propre profil reste possible si le pressing est suspendu
export class ProfilController {
  constructor(private service: ProfilService) {}

  @Patch()
  async modifier(@Body() dto: ModifierProfilDto, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.modifier(u, dto), 'Profil mis à jour');
  }

  @Post('photo')
  @HttpCode(200)
  @UseInterceptors(recevoirPhoto())
  async changerPhoto(@UploadedFile() fichier: FichierRecu | undefined, @UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.changerPhoto(u, fichier), 'Photo de profil enregistrée');
  }

  @Delete('photo')
  async retirerPhoto(@UtilisateurCourant() u: UtilisateurConnecte) {
    return avecMessage(await this.service.retirerPhoto(u), 'Photo de profil retirée');
  }

  @Get('photo/:id')
  lirePhoto(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.lirePhoto(u, id);
  }
}

@Module({ controllers: [ProfilController], providers: [ProfilService] })
export class ProfilModule {}
