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
exports.RolesModule = exports.RolesController = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const permissions_1 = require("../common/permissions");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
let RolesController = class RolesController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async lister(u) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const roles = await this.prisma.role.findMany({
            where: { OR: [{ pressingId: null }, { pressingId }] },
            include: { rolesPermissions: { include: { permission: true } } },
            orderBy: { creeLe: 'asc' },
        });
        return roles.map(({ rolesPermissions, ...role }) => ({
            ...role,
            permissions: rolesPermissions.map((rp) => rp.permission.code),
        }));
    }
    catalogue() {
        return this.prisma.permission.findMany({
            where: { NOT: { module: 'plateforme' } },
            orderBy: [{ module: 'asc' }, { code: 'asc' }],
        });
    }
};
exports.RolesController = RolesController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], RolesController.prototype, "lister", null);
__decorate([
    (0, common_1.Get)('permissions'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], RolesController.prototype, "catalogue", null);
exports.RolesController = RolesController = __decorate([
    (0, common_1.Controller)('roles'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.UTILISATEURS_GERER.code),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RolesController);
let RolesModule = class RolesModule {
};
exports.RolesModule = RolesModule;
exports.RolesModule = RolesModule = __decorate([
    (0, common_1.Module)({ controllers: [RolesController] })
], RolesModule);
//# sourceMappingURL=roles.module.js.map