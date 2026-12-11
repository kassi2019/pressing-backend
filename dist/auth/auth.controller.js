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
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const reponse_1 = require("../common/reponse");
const auth_service_1 = require("./auth.service");
const auth_dto_1 = require("./auth.dto");
const decorateurs_1 = require("./decorateurs");
const infosClient = (req) => ({
    adresseIp: req.ip,
    navigateur: req.headers['user-agent'],
});
let AuthController = class AuthController {
    constructor(auth) {
        this.auth = auth;
    }
    async connexion(dto, req) {
        const { jetonAcces, jetonRenouvellement, utilisateur } = await this.auth.connecter(dto.matricule, dto.motDePasse, infosClient(req));
        return (0, reponse_1.avecMessage)({ jetonAcces, jetonRenouvellement, utilisateur }, 'Connexion réussie');
    }
    async renouveler(dto, req) {
        const { jetonAcces, jetonRenouvellement, utilisateur } = await this.auth.renouveler(dto.jetonRenouvellement, infosClient(req));
        return { jetonAcces, jetonRenouvellement, utilisateur };
    }
    async deconnexion(dto, utilisateur, req) {
        await this.auth.deconnecter(dto.jetonRenouvellement, utilisateur, infosClient(req));
        return (0, reponse_1.avecMessage)(null, 'Déconnexion effectuée');
    }
    moi(utilisateur) {
        return utilisateur;
    }
    async changerMotDePasse(dto, utilisateur, req) {
        await this.auth.changerMotDePasse(utilisateur, dto.ancienMotDePasse, dto.nouveauMotDePasse, infosClient(req));
        return (0, reponse_1.avecMessage)(null, 'Mot de passe modifié');
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, decorateurs_1.Public)(),
    (0, common_1.Post)('connexion'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_dto_1.ConnexionDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "connexion", null);
__decorate([
    (0, decorateurs_1.Public)(),
    (0, common_1.Post)('renouveler'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_dto_1.RenouvellementDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "renouveler", null);
__decorate([
    (0, common_1.Post)('deconnexion'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "deconnexion", null);
__decorate([
    (0, common_1.Get)('moi'),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "moi", null);
__decorate([
    (0, common_1.Post)('mot-de-passe'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_dto_1.ChangerMotDePasseDto, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "changerMotDePasse", null);
exports.AuthController = AuthController = __decorate([
    (0, common_1.Controller)('auth'),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __metadata("design:paramtypes", [auth_service_1.AuthService])
], AuthController);
//# sourceMappingURL=auth.controller.js.map