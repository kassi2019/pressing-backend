/**
 * =============================================================================
 * PHOTOS (cahier §5.5 « photos compressées et horodatées », §4.5, test T13)
 * =============================================================================
 *   GET  /photos/:id             le fichier image (après contrôle des droits)
 *   POST /vetements/:id/photos   ajouter une photo d'état à un vêtement
 *   (les photos de réclamation : POST /reclamations/:id/photos)
 *
 * Stockage PRIVÉ sur le disque du serveur (dossier STOCKAGE_DOSSIER du .env,
 * par défaut pressing-backend/uploads) : aucune URL publique. La base garde
 * seulement la « clé » du fichier ; l'image n'est servie qu'à un utilisateur
 * connecté du même pressing, qui a accès à l'agence et le droit de voir
 * l'objet (vêtement ou réclamation).
 *
 * Le navigateur réduit et compresse la photo (JPEG ~1600 px) avant l'envoi.
 * Le serveur vérifie le contenu réel du fichier (JPEG, PNG ou WebP) et refuse
 * tout le reste, quelle que soit l'extension annoncée.
 *
 * Les photos sont des éléments de constat : on ne les supprime pas.
 * =============================================================================
 */
import {
  BadRequestException, Body, Controller, ForbiddenException, Get, Global, Injectable, Module, NotFoundException, Param, ParseIntPipe,
  Post, StreamableFile, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PERMISSIONS } from '../common/permissions';
import { STATUT_VETEMENT, TYPE_PHOTO } from '../common/constantes';
import { avecMessage } from '../common/reponse';
import { UneDesPermissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte } from '../auth/utilisateur-connecte';

/** Taille maximale d'une photo reçue (déjà compressée par le navigateur). */
export const TAILLE_MAX_PHOTO = 5 * 1024 * 1024;
/** Nombre maximal de photos par vêtement ou par réclamation. */
export const MAX_PHOTOS_PAR_OBJET = 10;

/** Fichier reçu par multer (stockage en mémoire). */
export interface FichierRecu {
  buffer: Buffer;
  size: number;
  mimetype: string;
  originalname: string;
}

/** Options de réception d'une photo (champ « photo » du formulaire). */
export const recevoirPhoto = () => FileInterceptor('photo', { limits: { fileSize: TAILLE_MAX_PHOTO, files: 1 } });

export class AjouterPhotoDto {
  @IsOptional() @IsString() @MaxLength(200) legende?: string;
  @IsOptional() @IsIn([TYPE_PHOTO.RECEPTION, TYPE_PHOTO.DEFAUT, TYPE_PHOTO.REMISE]) type?: string;
}

/** Champs d'une photo renvoyés aux écrans (jamais la clé du fichier). */
export const CHAMPS_PHOTO = {
  id: true, type: true, legende: true, creeLe: true,
  creePar: { select: { matricule: true, nom: true, prenoms: true } },
} as const;

/** Reconnaît le format réel d'après les premiers octets du fichier. */
function formatImage(b: Buffer): { ext: string; mime: string } | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}

@Injectable()
export class PhotosService {
  private readonly dossier = path.resolve(process.env.STOCKAGE_DOSSIER || path.join(process.cwd(), 'uploads'));

  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  /**
   * Enregistre le fichier sur le disque puis la ligne en base.
   * rattachement : { vetementId } ou { reclamationId }
   */
  async enregistrer(
    u: UtilisateurConnecte,
    fichier: FichierRecu | undefined,
    rattachement: { vetementId?: number; reclamationId?: number },
    type: string,
    legende?: string,
  ) {
    const pressingId = exigerPressing(u);
    const deja = await this.prisma.photo.count({ where: { pressingId, ...rattachement } });
    if (deja >= MAX_PHOTOS_PAR_OBJET) throw new BadRequestException(`${MAX_PHOTOS_PAR_OBJET} photos au maximum`);

    const maintenant = new Date();
    const mois = maintenant.toISOString().slice(0, 7);
    const { cle, mime: typeMime } = await this.ecrireImage(`p${pressingId}/${mois}`, fichier);

    return this.prisma.photo.create({
      data: {
        pressingId, ...rattachement, cleFichier: cle, typeMime, type, creeParId: u.id, creeLe: maintenant,
        tailleOctets: fichier.size, legende: legende?.trim() || null,
      },
      select: CHAMPS_PHOTO,
    });
  }

  /**
   * Vérifie le contenu réel de l'image puis l'écrit dans le stockage privé,
   * sous le dossier « prefixe ». Renvoie la clé du fichier et son type.
   */
  async ecrireImage(prefixe: string, fichier: FichierRecu | undefined) {
    if (!fichier?.buffer?.length) throw new BadRequestException('Aucune photo reçue');
    const format = formatImage(fichier.buffer);
    if (!format) throw new BadRequestException('Format non accepté : envoyez une photo JPEG, PNG ou WebP.');
    const cle = `${prefixe}/${randomUUID()}.${format.ext}`;
    const chemin = this.chemin(cle);
    await mkdir(path.dirname(chemin), { recursive: true });
    await writeFile(chemin, fichier.buffer, { flag: 'wx' });
    return { cle, mime: format.mime };
  }

  /** Envoie une image du stockage (les droits ont été vérifiés par l'appelant). */
  fluxImage(cle: string, nom: string) {
    const chemin = this.chemin(cle);
    if (!existsSync(chemin)) throw new NotFoundException('Fichier de la photo introuvable sur le serveur');
    const ext = path.extname(cle).slice(1);
    const type = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext] ?? 'application/octet-stream';
    return new StreamableFile(createReadStream(chemin), { type, disposition: `inline; filename="${nom}.${ext}"` });
  }

  /** Supprime un fichier du stockage (photo de profil remplacée) ; erreurs ignorées. */
  async supprimerFichier(cle: string) {
    await unlink(this.chemin(cle)).catch(() => undefined);
  }

  /** Chemin complet d'une clé, sans jamais sortir du dossier de stockage. */
  private chemin(cle: string) {
    const complet = path.resolve(this.dossier, cle);
    if (!complet.startsWith(this.dossier + path.sep)) throw new ForbiddenException('Chemin de fichier invalide');
    return complet;
  }

  /** Lit une photo si l'utilisateur a le droit de voir l'objet auquel elle est rattachée. */
  async lire(u: UtilisateurConnecte, id: number) {
    const pressingId = exigerPressing(u);
    const p = await this.prisma.photo.findFirst({
      where: { id, pressingId },
      include: {
        vetement: { select: { commande: { select: { agenceId: true } } } },
        reclamation: { select: { commande: { select: { agenceId: true } } } },
      },
    });
    // Photo d'un autre pressing = inconnue (aucune fuite d'information)
    if (!p) throw new NotFoundException('Photo introuvable');

    const peut = (code: string) => u.permissions.includes(code);
    const agenceId = p.reclamation?.commande.agenceId ?? p.vetement?.commande.agenceId;
    const droit = p.reclamationId
      ? peut(PERMISSIONS.RECLAMATIONS_VOIR.code)
      : peut(PERMISSIONS.PRODUCTION_VOIR.code) || peut(PERMISSIONS.COMMANDES_VOIR.code);
    if (!droit || agenceId === undefined || !u.agenceIds.includes(agenceId)) {
      throw new ForbiddenException("Vous n'avez pas accès à cette photo.");
    }

    const chemin = this.chemin(p.cleFichier);
    if (!existsSync(chemin)) throw new NotFoundException('Fichier de la photo introuvable sur le serveur');
    return new StreamableFile(createReadStream(chemin), {
      type: p.typeMime ?? 'application/octet-stream',
      disposition: `inline; filename="photo-${p.id}.${path.extname(p.cleFichier).slice(1)}"`,
    });
  }

  /** Photo d'état d'un vêtement (réception, défaut, remise). */
  async ajouterAuVetement(u: UtilisateurConnecte, vetementId: number, fichier: FichierRecu | undefined, dto: AjouterPhotoDto) {
    const pressingId = exigerPressing(u);
    const v = await this.prisma.vetement.findFirst({
      where: { id: vetementId, pressingId },
      select: { id: true, code: true, statut: true, commande: { select: { agenceId: true } } },
    });
    if (!v) throw new NotFoundException('Vêtement introuvable');
    if (!u.agenceIds.includes(v.commande.agenceId)) throw new ForbiddenException("Vous n'avez pas accès à cette agence.");
    if (v.statut === STATUT_VETEMENT.CANCELLED) throw new BadRequestException('Vêtement annulé');

    const type = dto.type ?? (v.statut === STATUT_VETEMENT.RECEIVED ? TYPE_PHOTO.RECEPTION : TYPE_PHOTO.DEFAUT);
    const photo = await this.enregistrer(u, fichier, { vetementId }, type, dto.legende);
    await this.audit.enregistrer({
      pressingId, utilisateurId: u.id, action: 'PHOTO', entite: 'Vetement', entiteId: vetementId,
      details: { code: v.code, photoId: photo.id, type },
    });
    return photo;
  }
}

@Controller()
export class PhotosController {
  constructor(private service: PhotosService) {}

  @Get('photos/:id')
  @UneDesPermissions(PERMISSIONS.RECLAMATIONS_VOIR.code, PERMISSIONS.PRODUCTION_VOIR.code, PERMISSIONS.COMMANDES_VOIR.code)
  lire(@Param('id', ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
    return this.service.lire(u, id);
  }

  @Post('vetements/:id/photos')
  @UneDesPermissions(PERMISSIONS.COMMANDES_CREER.code, PERMISSIONS.COMMANDES_MODIFIER.code, PERMISSIONS.PRODUCTION_MODIFIER.code)
  @UseInterceptors(recevoirPhoto())
  async ajouter(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() fichier: FichierRecu | undefined,
    @Body() dto: AjouterPhotoDto,
    @UtilisateurCourant() u: UtilisateurConnecte,
  ) {
    return avecMessage(await this.service.ajouterAuVetement(u, id, fichier, dto), 'Photo ajoutée');
  }
}

@Global()
@Module({
  controllers: [PhotosController],
  providers: [PhotosService],
  exports: [PhotosService],
})
export class PhotosModule {}
