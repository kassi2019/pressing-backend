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
exports.CommandesModule = exports.QrController = exports.ImpressionsController = exports.CommandesController = exports.ImpressionsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const permissions_1 = require("../common/permissions");
const reponse_1 = require("../common/reponse");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
const commandes_dto_1 = require("./commandes.dto");
const commandes_service_1 = require("./commandes.service");
let ImpressionsService = class ImpressionsService {
    constructor(prisma, commandes) {
        this.prisma = prisma;
        this.commandes = commandes;
    }
    async demander(u, commandeId, dto) {
        const commande = await this.commandes.detail(u, commandeId);
        let referenceId = null;
        if (dto.typeDocument === 'RECU_PAIEMENT') {
            if (!dto.referenceId || !commande.paiements.some((p) => p.id === dto.referenceId)) {
                throw new common_1.BadRequestException('Paiement introuvable pour cette commande');
            }
            referenceId = String(dto.referenceId);
        }
        else if (dto.typeDocument === 'RECU_RETRAIT') {
            if (!dto.referenceId || !commande.retraits.some((r) => r.id === dto.referenceId)) {
                throw new common_1.BadRequestException('Retrait introuvable pour cette commande');
            }
            referenceId = String(dto.referenceId);
        }
        const impression = await this.enregistrer(u, { commandeId, typeDocument: dto.typeDocument, referenceId });
        return { impression, commande };
    }
    async enregistrer(u, doc) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const memeDocument = { pressingId, commandeId: doc.commandeId, typeDocument: doc.typeDocument, referenceId: doc.referenceId, statut: 'IMPRIME' };
        const original = await this.prisma.impression.findFirst({ where: memeDocument, orderBy: { id: 'asc' }, select: { id: true } });
        const dejaImprimees = original ? await this.prisma.impression.count({ where: memeDocument }) : 0;
        if (original && !u.permissions.includes(permissions_1.PERMISSIONS.IMPRESSION_REIMPRIMER.code)) {
            throw new common_1.ForbiddenException('Ce document a déjà été imprimé. La réimpression (duplicata) demande une autorisation.');
        }
        const impression = await this.prisma.impression.create({
            data: {
                pressingId,
                commandeId: doc.commandeId,
                typeDocument: doc.typeDocument,
                referenceId: doc.referenceId,
                statut: 'EN_ATTENTE',
                numeroCopie: dejaImprimees + 1,
                impressionOriginaleId: original?.id ?? null,
                demandeeParId: u.id,
            },
            select: { id: true, numeroCopie: true, typeDocument: true, referenceId: true, creeLe: true },
        });
        return { ...impression, duplicata: impression.numeroCopie > 1 };
    }
    async resultat(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const impression = await this.prisma.impression.findFirst({ where: { id, pressingId } });
        if (!impression)
            throw new common_1.NotFoundException('Impression introuvable');
        if (impression.demandeeParId !== u.id)
            throw new common_1.ForbiddenException('Seule la personne qui a lancé l’impression peut la confirmer');
        if (impression.statut !== 'EN_ATTENTE')
            throw new common_1.BadRequestException('Cette impression est déjà confirmée');
        if (dto.statut === 'IMPRIME' && dto.demiFeuilleRestante !== undefined && impression.commandeId) {
            const commande = await this.prisma.commande.findFirst({ where: { id: impression.commandeId, pressingId }, select: { agenceId: true } });
            if (commande) {
                await this.prisma.agence.update({ where: { id: commande.agenceId }, data: { demiFeuilleDisponible: dto.demiFeuilleRestante } });
            }
        }
        return this.prisma.impression.update({
            where: { id },
            data: {
                statut: dto.statut,
                imprimeLe: dto.statut === 'IMPRIME' ? new Date() : null,
                messageErreur: dto.statut === 'ECHEC' ? dto.messageErreur?.trim() || 'Échec signalé par l’utilisateur' : null,
            },
            select: { id: true, statut: true, numeroCopie: true },
        });
    }
};
exports.ImpressionsService = ImpressionsService;
exports.ImpressionsService = ImpressionsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        commandes_service_1.CommandesService])
], ImpressionsService);
let CommandesController = class CommandesController {
    constructor(service, impressions) {
        this.service = service;
        this.impressions = impressions;
    }
    async creer(dto, u, cle) {
        const { commande, dejaCreee } = await this.service.creer(u, dto, cle);
        return (0, reponse_1.avecMessage)(commande, dejaCreee ? `Commande ${commande.numero} déjà enregistrée` : `Commande ${commande.numero} créée`);
    }
    rechercher(filtres, u) {
        return this.service.rechercher(u, filtres);
    }
    detail(id, u) {
        return this.service.detail(u, id);
    }
    async annuler(id, dto, u) {
        const commande = await this.service.annuler(u, id, dto);
        return (0, reponse_1.avecMessage)(commande, `Commande ${commande.numero} annulée`);
    }
    demanderImpression(id, dto, u) {
        return this.impressions.demander(u, id, dto);
    }
};
exports.CommandesController = CommandesController;
__decorate([
    (0, common_1.Post)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.COMMANDES_CREER.code),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __param(2, (0, common_1.Headers)('idempotency-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [commandes_dto_1.CreerCommandeDto, Object, String]),
    __metadata("design:returntype", Promise)
], CommandesController.prototype, "creer", null);
__decorate([
    (0, common_1.Get)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.COMMANDES_VOIR.code),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [commandes_dto_1.RechercheCommandesDto, Object]),
    __metadata("design:returntype", void 0)
], CommandesController.prototype, "rechercher", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.COMMANDES_VOIR.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], CommandesController.prototype, "detail", null);
__decorate([
    (0, common_1.Post)(':id/annuler'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.COMMANDES_ANNULER.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, commandes_dto_1.AnnulerCommandeDto, Object]),
    __metadata("design:returntype", Promise)
], CommandesController.prototype, "annuler", null);
__decorate([
    (0, common_1.Post)(':id/impressions'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.COMMANDES_VOIR.code),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, commandes_dto_1.DemanderImpressionDto, Object]),
    __metadata("design:returntype", void 0)
], CommandesController.prototype, "demanderImpression", null);
exports.CommandesController = CommandesController = __decorate([
    (0, common_1.Controller)('commandes'),
    __metadata("design:paramtypes", [commandes_service_1.CommandesService,
        ImpressionsService])
], CommandesController);
let ImpressionsController = class ImpressionsController {
    constructor(impressions) {
        this.impressions = impressions;
    }
    resultat(id, dto, u) {
        return this.impressions.resultat(u, id, dto);
    }
};
exports.ImpressionsController = ImpressionsController;
__decorate([
    (0, common_1.Patch)(':id'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.COMMANDES_VOIR.code),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, commandes_dto_1.ResultatImpressionDto, Object]),
    __metadata("design:returntype", void 0)
], ImpressionsController.prototype, "resultat", null);
exports.ImpressionsController = ImpressionsController = __decorate([
    (0, common_1.Controller)('impressions'),
    __metadata("design:paramtypes", [ImpressionsService])
], ImpressionsController);
let QrController = class QrController {
    constructor(service) {
        this.service = service;
    }
    resoudre(jeton, u) {
        return this.service.resoudreQr(u, jeton);
    }
};
exports.QrController = QrController;
__decorate([
    (0, common_1.Get)(':jeton'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.COMMANDES_VOIR.code, permissions_1.PERMISSIONS.PRODUCTION_VOIR.code),
    __param(0, (0, common_1.Param)('jeton')),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], QrController.prototype, "resoudre", null);
exports.QrController = QrController = __decorate([
    (0, common_1.Controller)('qr'),
    __metadata("design:paramtypes", [commandes_service_1.CommandesService])
], QrController);
let CommandesModule = class CommandesModule {
};
exports.CommandesModule = CommandesModule;
exports.CommandesModule = CommandesModule = __decorate([
    (0, common_1.Module)({
        controllers: [CommandesController, ImpressionsController, QrController],
        providers: [commandes_service_1.CommandesService, ImpressionsService],
        exports: [commandes_service_1.CommandesService, ImpressionsService],
    })
], CommandesModule);
//# sourceMappingURL=commandes.module.js.map