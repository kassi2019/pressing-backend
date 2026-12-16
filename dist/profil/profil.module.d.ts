import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { FichierRecu, PhotosService } from '../photos/photos.module';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class ModifierProfilDto {
    nom?: string;
    prenoms?: string;
    telephone?: string;
    email?: string;
}
export declare class ProfilService {
    private prisma;
    private audit;
    private photos;
    constructor(prisma: PrismaService, audit: AuditService, photos: PhotosService);
    modifier(u: UtilisateurConnecte, dto: ModifierProfilDto): Promise<UtilisateurConnecte>;
    changerPhoto(u: UtilisateurConnecte, fichier: FichierRecu | undefined): Promise<UtilisateurConnecte>;
    retirerPhoto(u: UtilisateurConnecte): Promise<UtilisateurConnecte>;
    lirePhoto(u: UtilisateurConnecte, id: number): Promise<import("@nestjs/common").StreamableFile>;
}
export declare class ProfilController {
    private service;
    constructor(service: ProfilService);
    modifier(dto: ModifierProfilDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<UtilisateurConnecte>>;
    changerPhoto(fichier: FichierRecu | undefined, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<UtilisateurConnecte>>;
    retirerPhoto(u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<UtilisateurConnecte>>;
    lirePhoto(id: number, u: UtilisateurConnecte): Promise<import("@nestjs/common").StreamableFile>;
}
export declare class ProfilModule {
}
