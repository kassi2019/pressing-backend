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
exports.MonPressingModule = exports.MonPressingController = exports.ModifierMonPressingDto = void 0;
const common_1 = require("@nestjs/common");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const reponse_1 = require("../common/reponse");
const abonnement_1 = require("../common/abonnement");
const constantes_1 = require("../common/constantes");
const fonctionnalites_1 = require("../common/fonctionnalites");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
class ModifierMonPressingDto {
}
exports.ModifierMonPressingDto = ModifierMonPressingDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", String)
], ModifierMonPressingDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], ModifierMonPressingDto.prototype, "raisonSociale", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], ModifierMonPressingDto.prototype, "telephone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)({}, { message: 'Adresse e-mail invalide' }),
    __metadata("design:type", String)
], ModifierMonPressingDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], ModifierMonPressingDto.prototype, "adresse", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(720),
    __metadata("design:type", Number)
], ModifierMonPressingDto.prototype, "delaiNormalHeures", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(720),
    __metadata("design:type", Number)
], ModifierMonPressingDto.prototype, "delaiExpressHeures", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ModifierMonPressingDto.prototype, "retraitPartielAutorise", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], ModifierMonPressingDto.prototype, "enteteTicket", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], ModifierMonPressingDto.prototype, "piedTicket", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], ModifierMonPressingDto.prototype, "conditionsTicket", void 0);
let MonPressingController = class MonPressingController {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async lire(u) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const pressing = await this.prisma.pressing.findUniqueOrThrow({ where: { id: pressingId } });
        const [enCours, abonnement, agences, utilisateurs, commandesDuMois] = await Promise.all([
            (0, abonnement_1.abonnementEnCours)(this.prisma, pressingId),
            this.prisma.abonnement.findFirst({
                where: { pressingId },
                orderBy: { debutLe: 'desc' },
                include: { formule: { select: { libelle: true } } },
            }),
            this.prisma.agence.count({ where: { pressingId, actif: true } }),
            this.prisma.utilisateur.count({ where: { pressingId, actif: true } }),
            this.prisma.commande.count({ where: { pressingId, deposeLe: { gte: (0, abonnement_1.debutDuMois)() }, statut: { not: constantes_1.STATUT_COMMANDE.CANCELLED } } }),
        ]);
        const formule = enCours
            ? {
                code: enCours.formule.code,
                libelle: enCours.formule.libelle,
                prixAbonnement: enCours.prixAbonnement,
                dureeMois: enCours.dureeMois,
                fonctionnalites: (0, fonctionnalites_1.lireFonctionnalites)(enCours.fonctionnalites),
                maxAgences: enCours.maxAgences,
                maxUtilisateurs: enCours.maxUtilisateurs,
                maxCommandesParMois: enCours.maxCommandesParMois,
            }
            : null;
        return {
            ...pressing, formule, dernierAbonnement: abonnement, utilisation: { agences, utilisateurs, commandesDuMois },
            abonnementsActifs: (0, abonnement_1.abonnementsActifs)(),
        };
    }
    async modifier(dto, u) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const pressing = await this.prisma.pressing.update({ where: { id: pressingId }, data: dto });
        await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'Pressing', entiteId: pressingId, details: dto });
        return (0, reponse_1.avecMessage)(pressing, 'Paramètres enregistrés');
    }
};
exports.MonPressingController = MonPressingController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MonPressingController.prototype, "lire", null);
__decorate([
    (0, common_1.Patch)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.PARAMETRES_GERER.code),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ModifierMonPressingDto, Object]),
    __metadata("design:returntype", Promise)
], MonPressingController.prototype, "modifier", null);
exports.MonPressingController = MonPressingController = __decorate([
    (0, common_1.Controller)('mon-pressing'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], MonPressingController);
let MonPressingModule = class MonPressingModule {
};
exports.MonPressingModule = MonPressingModule;
exports.MonPressingModule = MonPressingModule = __decorate([
    (0, common_1.Module)({ controllers: [MonPressingController] })
], MonPressingModule);
//# sourceMappingURL=mon-pressing.module.js.map