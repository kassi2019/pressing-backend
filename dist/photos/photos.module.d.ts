import { StreamableFile } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare const TAILLE_MAX_PHOTO: number;
export declare const MAX_PHOTOS_PAR_OBJET = 10;
export interface FichierRecu {
    buffer: Buffer;
    size: number;
    mimetype: string;
    originalname: string;
}
export declare const recevoirPhoto: () => import("@nestjs/common").Type<import("@nestjs/common").NestInterceptor<any, any>>;
export declare class AjouterPhotoDto {
    legende?: string;
    type?: string;
}
export declare const CHAMPS_PHOTO: {
    readonly id: true;
    readonly type: true;
    readonly legende: true;
    readonly creeLe: true;
    readonly creePar: {
        readonly select: {
            readonly matricule: true;
            readonly nom: true;
            readonly prenoms: true;
        };
    };
};
export declare class PhotosService {
    private prisma;
    private audit;
    private readonly dossier;
    constructor(prisma: PrismaService, audit: AuditService);
    enregistrer(u: UtilisateurConnecte, fichier: FichierRecu | undefined, rattachement: {
        vetementId?: number;
        reclamationId?: number;
    }, type: string, legende?: string): Promise<{
        creeLe: Date;
        id: number;
        creePar: {
            nom: string;
            matricule: string;
            prenoms: string;
        };
        type: string;
        legende: string;
    }>;
    ecrireImage(prefixe: string, fichier: FichierRecu | undefined): Promise<{
        cle: string;
        mime: string;
    }>;
    fluxImage(cle: string, nom: string): StreamableFile;
    supprimerFichier(cle: string): Promise<void>;
    private chemin;
    lire(u: UtilisateurConnecte, id: number): Promise<StreamableFile>;
    ajouterAuVetement(u: UtilisateurConnecte, vetementId: number, fichier: FichierRecu | undefined, dto: AjouterPhotoDto): Promise<{
        creeLe: Date;
        id: number;
        creePar: {
            nom: string;
            matricule: string;
            prenoms: string;
        };
        type: string;
        legende: string;
    }>;
}
export declare class PhotosController {
    private service;
    constructor(service: PhotosService);
    lire(id: number, u: UtilisateurConnecte): Promise<StreamableFile>;
    ajouter(id: number, fichier: FichierRecu | undefined, dto: AjouterPhotoDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        creePar: {
            nom: string;
            matricule: string;
            prenoms: string;
        };
        type: string;
        legende: string;
    }>>;
}
export declare class PhotosModule {
}
