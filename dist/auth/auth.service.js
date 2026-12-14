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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const bcrypt = require("bcryptjs");
const crypto_1 = require("crypto");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const constantes_1 = require("../common/constantes");
const essai_1 = require("../common/essai");
const matricule_1 = require("../common/matricule");
const utilisateur_connecte_1 = require("./utilisateur-connecte");
const MESSAGE_ECHEC = 'Matricule ou mot de passe incorrect';
const empreinte = (jeton) => (0, crypto_1.createHash)('sha256').update(jeton).digest('hex');
let AuthService = class AuthService {
    constructor(prisma, jwt, config, audit) {
        this.prisma = prisma;
        this.jwt = jwt;
        this.config = config;
        this.audit = audit;
    }
    async connecter(matriculeSaisi, motDePasse, client) {
        const matricule = (0, matricule_1.normaliserMatricule)(matriculeSaisi);
        const utilisateur = await this.prisma.utilisateur.findUnique({
            where: { matricule },
            include: { pressing: { select: { statut: true, finEssaiLe: true } } },
        });
        if (utilisateur?.bloqueJusquA && utilisateur.bloqueJusquA > new Date()) {
            const minutes = Math.ceil((utilisateur.bloqueJusquA.getTime() - Date.now()) / 60000);
            throw new common_1.UnauthorizedException(`Trop de tentatives échouées. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`);
        }
        const motDePasseCorrect = !!utilisateur && utilisateur.actif && (await bcrypt.compare(motDePasse, utilisateur.motDePasseHash));
        if (!utilisateur || !motDePasseCorrect) {
            await this.noterEchec(utilisateur?.id ?? null, utilisateur?.pressingId ?? null, matricule, client);
            throw new common_1.UnauthorizedException(MESSAGE_ECHEC);
        }
        if (utilisateur.pressing?.statut === constantes_1.STATUT_PRESSING.FERME) {
            throw new common_1.UnauthorizedException('Ce pressing est fermé. Contactez le support.');
        }
        if ((0, essai_1.essaiExpire)(utilisateur.pressing))
            throw (0, essai_1.erreurEssaiExpire)();
        await this.prisma.utilisateur.update({
            where: { id: utilisateur.id },
            data: { echecsConnexion: 0, bloqueJusquA: null, derniereConnexion: new Date() },
        });
        await this.audit.enregistrer({
            pressingId: utilisateur.pressingId,
            utilisateurId: utilisateur.id,
            action: 'CONNEXION',
            entite: 'Utilisateur',
            entiteId: String(utilisateur.id),
            adresseIp: client.adresseIp,
        });
        return this.ouvrirSession(utilisateur.id, utilisateur.matricule, client);
    }
    async renouveler(jeton, client) {
        const enregistrement = await this.prisma.jetonRenouvellement.findUnique({
            where: { empreinte: empreinte(jeton) },
            include: {
                utilisateur: {
                    select: { id: true, matricule: true, actif: true, pressingId: true, pressing: { select: { finEssaiLe: true } } },
                },
            },
        });
        if (!enregistrement)
            throw new common_1.UnauthorizedException('Session expirée, veuillez vous reconnecter.');
        if (enregistrement.revoqueLe) {
            await this.revoquerToutesLesSessions(enregistrement.utilisateurId);
            await this.audit.enregistrer({
                pressingId: enregistrement.utilisateur.pressingId,
                utilisateurId: enregistrement.utilisateurId,
                action: 'REUTILISATION_JETON',
                entite: 'Utilisateur',
                entiteId: String(enregistrement.utilisateurId),
                adresseIp: client.adresseIp,
            });
            throw new common_1.UnauthorizedException('Session invalide, veuillez vous reconnecter.');
        }
        if (enregistrement.expireLe < new Date() || !enregistrement.utilisateur.actif) {
            throw new common_1.UnauthorizedException('Session expirée, veuillez vous reconnecter.');
        }
        if ((0, essai_1.essaiExpire)(enregistrement.utilisateur.pressing))
            throw (0, essai_1.erreurEssaiExpire)();
        const session = await this.ouvrirSession(enregistrement.utilisateur.id, enregistrement.utilisateur.matricule, client);
        await this.prisma.jetonRenouvellement.update({
            where: { id: enregistrement.id },
            data: { revoqueLe: new Date(), remplacePar: session.idJeton },
        });
        return session;
    }
    async deconnecter(jeton, utilisateur, client) {
        if (jeton) {
            await this.prisma.jetonRenouvellement.updateMany({
                where: { empreinte: empreinte(jeton), utilisateurId: utilisateur.id, revoqueLe: null },
                data: { revoqueLe: new Date() },
            });
        }
        await this.audit.enregistrer({
            pressingId: utilisateur.pressingId,
            utilisateurId: utilisateur.id,
            action: 'DECONNEXION',
            entite: 'Utilisateur',
            entiteId: String(utilisateur.id),
            adresseIp: client.adresseIp,
        });
    }
    async changerMotDePasse(utilisateur, ancien, nouveau, client) {
        const compte = await this.prisma.utilisateur.findUniqueOrThrow({ where: { id: utilisateur.id } });
        if (!(await bcrypt.compare(ancien, compte.motDePasseHash))) {
            throw new common_1.BadRequestException("L'ancien mot de passe est incorrect.");
        }
        if (ancien === nouveau) {
            throw new common_1.BadRequestException("Le nouveau mot de passe doit être différent de l'ancien.");
        }
        await this.prisma.utilisateur.update({
            where: { id: utilisateur.id },
            data: { motDePasseHash: await bcrypt.hash(nouveau, 10), doitChangerMdp: false },
        });
        await this.audit.enregistrer({
            pressingId: utilisateur.pressingId,
            utilisateurId: utilisateur.id,
            action: 'CHANGEMENT_MOT_DE_PASSE',
            entite: 'Utilisateur',
            entiteId: String(utilisateur.id),
            adresseIp: client.adresseIp,
        });
    }
    async ouvrirSession(utilisateurId, matricule, client) {
        const contenu = { sub: utilisateurId, matricule };
        const jetonAcces = await this.jwt.signAsync(contenu);
        const jetonRenouvellement = (0, crypto_1.randomBytes)(48).toString('hex');
        const jours = Number(this.config.get('REFRESH_TOKEN_DAYS') ?? 7);
        const enregistrement = await this.prisma.jetonRenouvellement.create({
            data: {
                utilisateurId,
                empreinte: empreinte(jetonRenouvellement),
                expireLe: new Date(Date.now() + jours * 24 * 3600 * 1000),
                adresseIp: client.adresseIp?.slice(0, 64),
                navigateur: client.navigateur?.slice(0, 300),
            },
        });
        const utilisateur = await (0, utilisateur_connecte_1.chargerUtilisateurConnecte)(this.prisma, utilisateurId);
        return { jetonAcces, jetonRenouvellement, idJeton: enregistrement.id, utilisateur };
    }
    async noterEchec(utilisateurId, pressingId, matricule, client) {
        if (utilisateurId) {
            const max = Number(this.config.get('LOGIN_MAX_ATTEMPTS') ?? 5);
            const minutes = Number(this.config.get('LOGIN_LOCK_MINUTES') ?? 15);
            const compte = await this.prisma.utilisateur.update({
                where: { id: utilisateurId },
                data: { echecsConnexion: { increment: 1 } },
                select: { echecsConnexion: true },
            });
            if (compte.echecsConnexion >= max) {
                await this.prisma.utilisateur.update({
                    where: { id: utilisateurId },
                    data: { echecsConnexion: 0, bloqueJusquA: new Date(Date.now() + minutes * 60000) },
                });
            }
        }
        await this.audit.enregistrer({
            pressingId,
            utilisateurId,
            action: 'ECHEC_CONNEXION',
            entite: 'Utilisateur',
            entiteId: matricule,
            adresseIp: client.adresseIp,
        });
    }
    revoquerToutesLesSessions(utilisateurId) {
        return this.prisma.jetonRenouvellement.updateMany({
            where: { utilisateurId, revoqueLe: null },
            data: { revoqueLe: new Date() },
        });
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService,
        config_1.ConfigService,
        audit_service_1.AuditService])
], AuthService);
//# sourceMappingURL=auth.service.js.map