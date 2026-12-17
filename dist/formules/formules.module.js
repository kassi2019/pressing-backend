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
exports.FormulesModule = exports.FormulesController = exports.FormulesService = exports.ModifierFormuleDto = exports.CreerFormuleDto = void 0;
const common_1 = require("@nestjs/common");
const mapped_types_1 = require("@nestjs/mapped-types");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const reponse_1 = require("../common/reponse");
const fonctionnalites_1 = require("../common/fonctionnalites");
const decorateurs_1 = require("../auth/decorateurs");
const LIMITE_MESSAGE = { message: 'La limite doit être un nombre entier supérieur à 0 (laisser vide = illimité)' };
class CreerFormuleDto {
}
exports.CreerFormuleDto = CreerFormuleDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[A-Za-z0-9_]{2,30}$/, { message: 'Le code doit faire 2 à 30 lettres, chiffres ou _ (ex. ESSENTIEL)' }),
    __metadata("design:type", String)
], CreerFormuleDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le libellé est obligatoire' }),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreerFormuleDto.prototype, "libelle", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { message: "Frais d'acquisition invalides" }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(100_000_000),
    __metadata("design:type", Number)
], CreerFormuleDto.prototype, "fraisAcquisition", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { message: 'Prix invalide' }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(100_000_000),
    __metadata("design:type", Number)
], CreerFormuleDto.prototype, "prixAbonnement", void 0);
__decorate([
    (0, class_validator_1.IsInt)({ message: "La durée de l'abonnement doit être un nombre entier de mois" }),
    (0, class_validator_1.Min)(1, { message: 'Durée : 1 à 24 mois' }),
    (0, class_validator_1.Max)(24, { message: 'Durée : 1 à 24 mois' }),
    __metadata("design:type", Number)
], CreerFormuleDto.prototype, "dureeMois", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsIn)(fonctionnalites_1.CODES_FONCTIONNALITES, { each: true, message: 'Fonctionnalité inconnue' }),
    __metadata("design:type", Array)
], CreerFormuleDto.prototype, "fonctionnalites", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((_o, v) => v !== null),
    (0, class_validator_1.IsInt)(LIMITE_MESSAGE),
    (0, class_validator_1.Min)(1, LIMITE_MESSAGE),
    __metadata("design:type", Number)
], CreerFormuleDto.prototype, "maxAgences", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((_o, v) => v !== null),
    (0, class_validator_1.IsInt)(LIMITE_MESSAGE),
    (0, class_validator_1.Min)(1, LIMITE_MESSAGE),
    __metadata("design:type", Number)
], CreerFormuleDto.prototype, "maxUtilisateurs", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((_o, v) => v !== null),
    (0, class_validator_1.IsInt)(LIMITE_MESSAGE),
    (0, class_validator_1.Min)(1, LIMITE_MESSAGE),
    __metadata("design:type", Number)
], CreerFormuleDto.prototype, "maxCommandesParMois", void 0);
class ModifierFormuleDto extends (0, mapped_types_1.PartialType)((0, mapped_types_1.OmitType)(CreerFormuleDto, ['code'])) {
}
exports.ModifierFormuleDto = ModifierFormuleDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ModifierFormuleDto.prototype, "actif", void 0);
let FormulesService = class FormulesService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async lister() {
        const maintenant = new Date();
        const [formules, abonnes] = await Promise.all([
            this.prisma.formuleAbonnement.findMany({ orderBy: [{ actif: 'desc' }, { prixAbonnement: 'asc' }, { fraisAcquisition: 'asc' }] }),
            this.prisma.abonnement.groupBy({
                by: ['formuleId'],
                where: {
                    statut: constantes_1.STATUT_ABONNEMENT.ACTIF,
                    debutLe: { lte: maintenant },
                    OR: [{ finLe: null }, { finLe: { gte: maintenant } }],
                },
                _count: true,
            }),
        ]);
        const parFormule = new Map(abonnes.map((a) => [a.formuleId, a._count]));
        return formules.map((f) => ({ ...(0, fonctionnalites_1.avecFonctionnalites)(f), nbAbonnes: parFormule.get(f.id) ?? 0 }));
    }
    async creer(admin, dto) {
        const formule = await this.prisma.formuleAbonnement.create({
            data: { ...dto, code: dto.code.toUpperCase(), libelle: dto.libelle.trim(), fonctionnalites: (0, fonctionnalites_1.ecrireFonctionnalites)(dto.fonctionnalites) },
        });
        await this.audit.enregistrer({ utilisateurId: admin.id, action: 'CREATION', entite: 'FormuleAbonnement', entiteId: formule.id, details: dto });
        return (0, fonctionnalites_1.avecFonctionnalites)(formule);
    }
    async modifier(admin, id, dto) {
        const avant = await this.prisma.formuleAbonnement.findUnique({ where: { id } });
        if (!avant)
            throw new common_1.NotFoundException('Formule introuvable');
        const formule = await this.prisma.formuleAbonnement.update({
            where: { id },
            data: {
                ...dto,
                libelle: dto.libelle?.trim(),
                fonctionnalites: dto.fonctionnalites ? (0, fonctionnalites_1.ecrireFonctionnalites)(dto.fonctionnalites) : undefined,
            },
        });
        await this.audit.enregistrer({
            utilisateurId: admin.id, action: 'MODIFICATION', entite: 'FormuleAbonnement', entiteId: id,
            details: {
                avant: {
                    fraisAcquisition: Number(avant.fraisAcquisition), prixAbonnement: Number(avant.prixAbonnement), dureeMois: avant.dureeMois,
                    fonctionnalites: avant.fonctionnalites, maxAgences: avant.maxAgences, maxUtilisateurs: avant.maxUtilisateurs, maxCommandesParMois: avant.maxCommandesParMois, actif: avant.actif,
                },
                apres: dto,
            },
        });
        return (0, fonctionnalites_1.avecFonctionnalites)(formule);
    }
};
exports.FormulesService = FormulesService;
exports.FormulesService = FormulesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], FormulesService);
let FormulesController = class FormulesController {
    constructor(service) {
        this.service = service;
    }
    lister() {
        return this.service.lister();
    }
    async creer(dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.creer(u, dto), 'Formule créée');
    }
    async modifier(id, dto, u) {
        const formule = await this.service.modifier(u, id, dto);
        const message = dto.actif === false
            ? 'Formule désactivée : elle ne sera plus proposée'
            : 'Formule modifiée. Les abonnements en cours gardent leurs conditions ; la nouvelle version s’applique aux prochaines souscriptions.';
        return (0, reponse_1.avecMessage)(formule, message);
    }
};
exports.FormulesController = FormulesController;
__decorate([
    (0, common_1.Get)(),
    (0, decorateurs_1.Permissions)(),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.PLATEFORME_PRESSINGS.code, permissions_1.PERMISSIONS.PLATEFORME_ABONNEMENTS.code),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], FormulesController.prototype, "lister", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreerFormuleDto, Object]),
    __metadata("design:returntype", Promise)
], FormulesController.prototype, "creer", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ModifierFormuleDto, Object]),
    __metadata("design:returntype", Promise)
], FormulesController.prototype, "modifier", null);
exports.FormulesController = FormulesController = __decorate([
    (0, common_1.Controller)('admin/formules'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.PLATEFORME_ABONNEMENTS.code),
    __metadata("design:paramtypes", [FormulesService])
], FormulesController);
let FormulesModule = class FormulesModule {
};
exports.FormulesModule = FormulesModule;
exports.FormulesModule = FormulesModule = __decorate([
    (0, common_1.Module)({ controllers: [FormulesController], providers: [FormulesService] })
], FormulesModule);
//# sourceMappingURL=formules.module.js.map