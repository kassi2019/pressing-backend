"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PhotosModule = exports.PhotosController = exports.PhotosService = exports.CHAMPS_PHOTO = exports.AjouterPhotoDto = exports.recevoirPhoto = exports.MAX_PHOTOS_PAR_OBJET = exports.TAILLE_MAX_PHOTO = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const class_validator_1 = require("class-validator");
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const path = require("node:path");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const reponse_1 = require("../common/reponse");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
exports.TAILLE_MAX_PHOTO = 5 * 1024 * 1024;
exports.MAX_PHOTOS_PAR_OBJET = 10;
const recevoirPhoto = () => (0, platform_express_1.FileInterceptor)('photo', { limits: { fileSize: exports.TAILLE_MAX_PHOTO, files: 1 } });
exports.recevoirPhoto = recevoirPhoto;
class AjouterPhotoDto {
}
exports.AjouterPhotoDto = AjouterPhotoDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], AjouterPhotoDto.prototype, "legende", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([constantes_1.TYPE_PHOTO.RECEPTION, constantes_1.TYPE_PHOTO.DEFAUT, constantes_1.TYPE_PHOTO.REMISE]),
    __metadata("design:type", String)
], AjouterPhotoDto.prototype, "type", void 0);
exports.CHAMPS_PHOTO = {
    id: true, type: true, legende: true, creeLe: true,
    creePar: { select: { matricule: true, nom: true, prenoms: true } },
};
function formatImage(b) {
    if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
        return { ext: 'jpg', mime: 'image/jpeg' };
    if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
        return { ext: 'png', mime: 'image/png' };
    if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP')
        return { ext: 'webp', mime: 'image/webp' };
    return null;
}
let PhotosService = class PhotosService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
        this.dossier = path.resolve(process.env.STOCKAGE_DOSSIER || path.join(process.cwd(), 'uploads'));
    }
    async enregistrer(u, fichier, rattachement, type, legende) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const deja = await this.prisma.photo.count({ where: { pressingId, ...rattachement } });
        if (deja >= exports.MAX_PHOTOS_PAR_OBJET)
            throw new common_1.BadRequestException(`${exports.MAX_PHOTOS_PAR_OBJET} photos au maximum`);
        const maintenant = new Date();
        const mois = maintenant.toISOString().slice(0, 7);
        const { cle, mime: typeMime } = await this.ecrireImage(`p${pressingId}/${mois}`, fichier);
        return this.prisma.photo.create({
            data: {
                pressingId, ...rattachement, cleFichier: cle, typeMime, type, creeParId: u.id, creeLe: maintenant,
                tailleOctets: fichier.size, legende: legende?.trim() || null,
            },
            select: exports.CHAMPS_PHOTO,
        });
    }
    async ecrireImage(prefixe, fichier) {
        if (!fichier?.buffer?.length)
            throw new common_1.BadRequestException('Aucune photo reçue');
        const format = formatImage(fichier.buffer);
        if (!format)
            throw new common_1.BadRequestException('Format non accepté : envoyez une photo JPEG, PNG ou WebP.');
        const cle = `${prefixe}/${(0, node_crypto_1.randomUUID)()}.${format.ext}`;
        const chemin = this.chemin(cle);
        await (0, promises_1.mkdir)(path.dirname(chemin), { recursive: true });
        await (0, promises_1.writeFile)(chemin, fichier.buffer, { flag: 'wx' });
        return { cle, mime: format.mime };
    }
    fluxImage(cle, nom) {
        const chemin = this.chemin(cle);
        if (!(0, node_fs_1.existsSync)(chemin))
            throw new common_1.NotFoundException('Fichier de la photo introuvable sur le serveur');
        const ext = path.extname(cle).slice(1);
        const type = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext] ?? 'application/octet-stream';
        return new common_1.StreamableFile((0, node_fs_1.createReadStream)(chemin), { type, disposition: `inline; filename="${nom}.${ext}"` });
    }
    async supprimerFichier(cle) {
        await (0, promises_1.unlink)(this.chemin(cle)).catch(() => undefined);
    }
    chemin(cle) {
        const complet = path.resolve(this.dossier, cle);
        if (!complet.startsWith(this.dossier + path.sep))
            throw new common_1.ForbiddenException('Chemin de fichier invalide');
        return complet;
    }
    async lire(u, id) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const p = await this.prisma.photo.findFirst({
            where: { id, pressingId },
            include: {
                vetement: { select: { commande: { select: { agenceId: true } } } },
                reclamation: { select: { commande: { select: { agenceId: true } } } },
            },
        });
        if (!p)
            throw new common_1.NotFoundException('Photo introuvable');
        const peut = (code) => u.permissions.includes(code);
        const agenceId = p.reclamation?.commande.agenceId ?? p.vetement?.commande.agenceId;
        const droit = p.reclamationId
            ? peut(permissions_1.PERMISSIONS.RECLAMATIONS_VOIR.code)
            : peut(permissions_1.PERMISSIONS.PRODUCTION_VOIR.code) || peut(permissions_1.PERMISSIONS.COMMANDES_VOIR.code);
        if (!droit || agenceId === undefined || !u.agenceIds.includes(agenceId)) {
            throw new common_1.ForbiddenException("Vous n'avez pas accès à cette photo.");
        }
        const chemin = this.chemin(p.cleFichier);
        if (!(0, node_fs_1.existsSync)(chemin))
            throw new common_1.NotFoundException('Fichier de la photo introuvable sur le serveur');
        return new common_1.StreamableFile((0, node_fs_1.createReadStream)(chemin), {
            type: p.typeMime ?? 'application/octet-stream',
            disposition: `inline; filename="photo-${p.id}.${path.extname(p.cleFichier).slice(1)}"`,
        });
    }
    async ajouterAuVetement(u, vetementId, fichier, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const v = await this.prisma.vetement.findFirst({
            where: { id: vetementId, pressingId },
            select: { id: true, code: true, statut: true, commande: { select: { agenceId: true } } },
        });
        if (!v)
            throw new common_1.NotFoundException('Vêtement introuvable');
        if (!u.agenceIds.includes(v.commande.agenceId))
            throw new common_1.ForbiddenException("Vous n'avez pas accès à cette agence.");
        if (v.statut === constantes_1.STATUT_VETEMENT.CANCELLED)
            throw new common_1.BadRequestException('Vêtement annulé');
        const type = dto.type ?? (v.statut === constantes_1.STATUT_VETEMENT.RECEIVED ? constantes_1.TYPE_PHOTO.RECEPTION : constantes_1.TYPE_PHOTO.DEFAUT);
        const photo = await this.enregistrer(u, fichier, { vetementId }, type, dto.legende);
        await this.audit.enregistrer({
            pressingId, utilisateurId: u.id, action: 'PHOTO', entite: 'Vetement', entiteId: vetementId,
            details: { code: v.code, photoId: photo.id, type },
        });
        return photo;
    }
};
exports.PhotosService = PhotosService;
exports.PhotosService = PhotosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], PhotosService);
let PhotosController = class PhotosController {
    constructor(service) {
        this.service = service;
    }
    lire(id, u) {
        return this.service.lire(u, id);
    }
    async ajouter(id, fichier, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.ajouterAuVetement(u, id, fichier, dto), 'Photo ajoutée');
    }
};
exports.PhotosController = PhotosController;
__decorate([
    (0, common_1.Get)('photos/:id'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.RECLAMATIONS_VOIR.code, permissions_1.PERMISSIONS.PRODUCTION_VOIR.code, permissions_1.PERMISSIONS.COMMANDES_VOIR.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], PhotosController.prototype, "lire", null);
__decorate([
    (0, common_1.Post)('vetements/:id/photos'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.COMMANDES_CREER.code, permissions_1.PERMISSIONS.COMMANDES_MODIFIER.code, permissions_1.PERMISSIONS.PRODUCTION_MODIFIER.code),
    (0, common_1.UseInterceptors)((0, exports.recevoirPhoto)()),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object, AjouterPhotoDto, Object]),
    __metadata("design:returntype", Promise)
], PhotosController.prototype, "ajouter", null);
exports.PhotosController = PhotosController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [PhotosService])
], PhotosController);
let PhotosModule = class PhotosModule {
};
exports.PhotosModule = PhotosModule;
exports.PhotosModule = PhotosModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        controllers: [PhotosController],
        providers: [PhotosService],
        exports: [PhotosService],
    })
], PhotosModule);
//# sourceMappingURL=photos.module.js.map