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
exports.ProfilModule = exports.ProfilController = exports.ProfilService = exports.ModifierProfilDto = void 0;
const common_1 = require("@nestjs/common");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const reponse_1 = require("../common/reponse");
const photos_module_1 = require("../photos/photos.module");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
class ModifierProfilDto {
}
exports.ModifierProfilDto = ModifierProfilDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le nom est obligatoire' }),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], ModifierProfilDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], ModifierProfilDto.prototype, "prenoms", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], ModifierProfilDto.prototype, "telephone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)({}, { message: 'Adresse e-mail invalide' }),
    (0, class_validator_1.MaxLength)(180),
    __metadata("design:type", String)
], ModifierProfilDto.prototype, "email", void 0);
const ouNull = (v) => (v === undefined ? undefined : v.trim() || null);
let ProfilService = class ProfilService {
    constructor(prisma, audit, photos) {
        this.prisma = prisma;
        this.audit = audit;
        this.photos = photos;
    }
    async modifier(u, dto) {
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
        return (0, utilisateur_connecte_1.chargerUtilisateurConnecte)(this.prisma, u.id);
    }
    async changerPhoto(u, fichier) {
        const dossier = u.pressingId ? `p${u.pressingId}/profils` : 'plateforme/profils';
        const { cle } = await this.photos.ecrireImage(dossier, fichier);
        const avant = await this.prisma.utilisateur.findUniqueOrThrow({ where: { id: u.id }, select: { photoCle: true } });
        await this.prisma.utilisateur.update({ where: { id: u.id }, data: { photoCle: cle } });
        if (avant.photoCle)
            await this.photos.supprimerFichier(avant.photoCle);
        await this.audit.enregistrer({ pressingId: u.pressingId, utilisateurId: u.id, action: 'PHOTO_PROFIL', entite: 'Utilisateur', entiteId: String(u.id) });
        return (0, utilisateur_connecte_1.chargerUtilisateurConnecte)(this.prisma, u.id);
    }
    async retirerPhoto(u) {
        const avant = await this.prisma.utilisateur.findUniqueOrThrow({ where: { id: u.id }, select: { photoCle: true } });
        if (avant.photoCle) {
            await this.prisma.utilisateur.update({ where: { id: u.id }, data: { photoCle: null } });
            await this.photos.supprimerFichier(avant.photoCle);
        }
        return (0, utilisateur_connecte_1.chargerUtilisateurConnecte)(this.prisma, u.id);
    }
    async lirePhoto(u, id) {
        const cible = await this.prisma.utilisateur.findFirst({
            where: id === u.id ? { id } : { id, pressingId: u.pressingId ?? -1 },
            select: { photoCle: true },
        });
        if (!cible?.photoCle)
            throw new common_1.NotFoundException('Pas de photo de profil');
        return this.photos.fluxImage(cible.photoCle, `profil-${id}`);
    }
};
exports.ProfilService = ProfilService;
exports.ProfilService = ProfilService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        photos_module_1.PhotosService])
], ProfilService);
let ProfilController = class ProfilController {
    constructor(service) {
        this.service = service;
    }
    async modifier(dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifier(u, dto), 'Profil mis à jour');
    }
    async changerPhoto(fichier, u) {
        return (0, reponse_1.avecMessage)(await this.service.changerPhoto(u, fichier), 'Photo de profil enregistrée');
    }
    async retirerPhoto(u) {
        return (0, reponse_1.avecMessage)(await this.service.retirerPhoto(u), 'Photo de profil retirée');
    }
    lirePhoto(id, u) {
        return this.service.lirePhoto(u, id);
    }
};
exports.ProfilController = ProfilController;
__decorate([
    (0, common_1.Patch)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ModifierProfilDto, Object]),
    __metadata("design:returntype", Promise)
], ProfilController.prototype, "modifier", null);
__decorate([
    (0, common_1.Post)('photo'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseInterceptors)((0, photos_module_1.recevoirPhoto)()),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ProfilController.prototype, "changerPhoto", null);
__decorate([
    (0, common_1.Delete)('photo'),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ProfilController.prototype, "retirerPhoto", null);
__decorate([
    (0, common_1.Get)('photo/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], ProfilController.prototype, "lirePhoto", null);
exports.ProfilController = ProfilController = __decorate([
    (0, common_1.Controller)('profil'),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __metadata("design:paramtypes", [ProfilService])
], ProfilController);
let ProfilModule = class ProfilModule {
};
exports.ProfilModule = ProfilModule;
exports.ProfilModule = ProfilModule = __decorate([
    (0, common_1.Module)({ controllers: [ProfilController], providers: [ProfilService] })
], ProfilModule);
//# sourceMappingURL=profil.module.js.map