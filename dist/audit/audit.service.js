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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditModule = exports.AuditService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
let AuditService = class AuditService {
    constructor(prisma) {
        this.prisma = prisma;
        this.logger = new common_1.Logger('Audit');
    }
    async enregistrer(entree) {
        try {
            await this.prisma.journalAudit.create({
                data: {
                    pressingId: entree.pressingId ?? null,
                    utilisateurId: entree.utilisateurId ?? null,
                    action: entree.action,
                    entite: entree.entite,
                    entiteId: entree.entiteId == null ? null : String(entree.entiteId),
                    details: entree.details === undefined ? null : JSON.stringify(entree.details),
                    adresseIp: entree.adresseIp ?? null,
                },
            });
        }
        catch (erreur) {
            this.logger.error(`Écriture du journal impossible : ${erreur.message}`);
        }
    }
};
exports.AuditService = AuditService;
exports.AuditService = AuditService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AuditService);
let AuditModule = class AuditModule {
};
exports.AuditModule = AuditModule;
exports.AuditModule = AuditModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        providers: [AuditService],
        exports: [AuditService],
    })
], AuditModule);
//# sourceMappingURL=audit.service.js.map