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
exports.AgencesModule = exports.AgencesController = exports.AgencesService = exports.ModifierAgenceDto = exports.CreerAgenceDto = void 0;
const common_1 = require("@nestjs/common");
const mapped_types_1 = require("@nestjs/mapped-types");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const reponse_1 = require("../common/reponse");
const abonnement_1 = require("../common/abonnement");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
class CreerAgenceDto {
}
exports.CreerAgenceDto = CreerAgenceDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[A-Za-z0-9]{2,10}$/, { message: "Le code de l'agence doit faire 2 à 10 lettres ou chiffres (ex. MAR)" }),
    __metadata("design:type", String)
], CreerAgenceDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: "Le nom de l'agence est obligatoire" }),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreerAgenceDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], CreerAgenceDto.prototype, "adresse", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], CreerAgenceDto.prototype, "telephone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], CreerAgenceDto.prototype, "horaires", void 0);
class ModifierAgenceDto extends (0, mapped_types_1.PartialType)(CreerAgenceDto) {
}
exports.ModifierAgenceDto = ModifierAgenceDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ModifierAgenceDto.prototype, "actif", void 0);
let AgencesService = class AgencesService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    lister(u) {
        return this.prisma.agence.findMany({
            where: { pressingId: (0, utilisateur_connecte_1.exigerPressing)(u) },
            orderBy: [{ actif: 'desc' }, { nom: 'asc' }],
        });
    }
    async creer(u, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        await (0, abonnement_1.verifierLimiteAgences)(this.prisma, pressingId);
        const agence = await this.prisma.agence.create({
            data: { ...dto, code: dto.code.toUpperCase(), pressingId },
        });
        await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'CREATION', entite: 'Agence', entiteId: String(agence.id), details: dto });
        return agence;
    }
    async modifier(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const existante = await this.prisma.agence.findFirst({ where: { id, pressingId } });
        if (!existante)
            throw new common_1.NotFoundException('Agence introuvable');
        if (dto.actif === true && !existante.actif)
            await (0, abonnement_1.verifierLimiteAgences)(this.prisma, pressingId);
        const agence = await this.prisma.agence.update({
            where: { id },
            data: { ...dto, code: dto.code?.toUpperCase() },
        });
        await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'Agence', entiteId: String(id), details: dto });
        return agence;
    }
};
exports.AgencesService = AgencesService;
exports.AgencesService = AgencesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], AgencesService);
let AgencesController = class AgencesController {
    constructor(service) {
        this.service = service;
    }
    lister(u) {
        return this.service.lister(u);
    }
    async creer(dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.creer(u, dto), 'Agence créée');
    }
    async modifier(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifier(u, id, dto), 'Agence modifiée');
    }
};
exports.AgencesController = AgencesController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AgencesController.prototype, "lister", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreerAgenceDto, Object]),
    __metadata("design:returntype", Promise)
], AgencesController.prototype, "creer", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ModifierAgenceDto, Object]),
    __metadata("design:returntype", Promise)
], AgencesController.prototype, "modifier", null);
exports.AgencesController = AgencesController = __decorate([
    (0, common_1.Controller)('agences'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.PARAMETRES_GERER.code),
    __metadata("design:paramtypes", [AgencesService])
], AgencesController);
let AgencesModule = class AgencesModule {
};
exports.AgencesModule = AgencesModule;
exports.AgencesModule = AgencesModule = __decorate([
    (0, common_1.Module)({ controllers: [AgencesController], providers: [AgencesService] })
], AgencesModule);
//# sourceMappingURL=agences.module.js.map