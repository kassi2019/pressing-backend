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
exports.CircuitGuard = exports.PressingActifGuard = exports.PermissionsGuard = exports.JwtAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const passport_1 = require("@nestjs/passport");
const prisma_service_1 = require("../prisma/prisma.service");
const constantes_1 = require("../common/constantes");
const decorateurs_1 = require("./decorateurs");
const abonnement_1 = require("../common/abonnement");
const lireEtiquette = (reflector, cle, context) => reflector.getAllAndOverride(cle, [context.getHandler(), context.getClass()]);
let JwtAuthGuard = class JwtAuthGuard extends (0, passport_1.AuthGuard)('jwt') {
    constructor(reflector) {
        super();
        this.reflector = reflector;
    }
    canActivate(context) {
        if (lireEtiquette(this.reflector, decorateurs_1.CLE_PUBLIC, context))
            return true;
        return super.canActivate(context);
    }
};
exports.JwtAuthGuard = JwtAuthGuard;
exports.JwtAuthGuard = JwtAuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], JwtAuthGuard);
let PermissionsGuard = class PermissionsGuard {
    constructor(reflector) {
        this.reflector = reflector;
    }
    canActivate(context) {
        const requises = lireEtiquette(this.reflector, decorateurs_1.CLE_PERMISSIONS, context) ?? [];
        const auMoinsUne = lireEtiquette(this.reflector, decorateurs_1.CLE_UNE_DES_PERMISSIONS, context) ?? [];
        if (requises.length === 0 && auMoinsUne.length === 0)
            return true;
        const utilisateur = context.switchToHttp().getRequest().user;
        const possede = (p) => !!utilisateur?.permissions.includes(p);
        if (utilisateur && requises.every(possede) && (auMoinsUne.length === 0 || auMoinsUne.some(possede)))
            return true;
        throw new common_1.ForbiddenException("Accès refusé : votre profil n'a pas les droits nécessaires.");
    }
};
exports.PermissionsGuard = PermissionsGuard;
exports.PermissionsGuard = PermissionsGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], PermissionsGuard);
let PressingActifGuard = class PressingActifGuard {
    constructor(reflector, prisma) {
        this.reflector = reflector;
        this.prisma = prisma;
    }
    async canActivate(context) {
        const requete = context.switchToHttp().getRequest();
        if (['GET', 'HEAD', 'OPTIONS'].includes(requete.method))
            return true;
        if (lireEtiquette(this.reflector, decorateurs_1.CLE_PUBLIC, context))
            return true;
        if (lireEtiquette(this.reflector, decorateurs_1.CLE_AUTORISE_SI_SUSPENDU, context))
            return true;
        const utilisateur = requete.user;
        if (!utilisateur?.pressing)
            return true;
        if (utilisateur.pressing.statut !== constantes_1.STATUT_PRESSING.ACTIF) {
            throw new common_1.ForbiddenException('Votre pressing est suspendu : consultation uniquement. Contactez le support pour réactiver votre abonnement.');
        }
        if (!(0, abonnement_1.abonnementsActifs)())
            return true;
        const maintenant = new Date();
        const abonnementValide = await this.prisma.abonnement.findFirst({
            where: {
                pressingId: utilisateur.pressing.id,
                statut: constantes_1.STATUT_ABONNEMENT.ACTIF,
                debutLe: { lte: maintenant },
                OR: [{ finLe: null }, { finLe: { gte: maintenant } }],
            },
            select: { id: true },
        });
        if (!abonnementValide) {
            throw new common_1.ForbiddenException("L'abonnement de votre pressing a expiré : consultation uniquement. Contactez le support pour le renouveler.");
        }
        return true;
    }
};
exports.PressingActifGuard = PressingActifGuard;
exports.PressingActifGuard = PressingActifGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        prisma_service_1.PrismaService])
], PressingActifGuard);
let CircuitGuard = class CircuitGuard {
    constructor(reflector) {
        this.reflector = reflector;
    }
    canActivate(context) {
        if (!lireEtiquette(this.reflector, decorateurs_1.CLE_CIRCUIT_COMPLET, context))
            return true;
        const utilisateur = context.switchToHttp().getRequest().user;
        if (utilisateur?.pressing?.modeCircuit === constantes_1.MODE_CIRCUIT.SIMPLE) {
            throw new common_1.ForbiddenException("Fonction non disponible : votre pressing est en circuit simple (dépôt → retrait).");
        }
        return true;
    }
};
exports.CircuitGuard = CircuitGuard;
exports.CircuitGuard = CircuitGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], CircuitGuard);
//# sourceMappingURL=gardes.js.map