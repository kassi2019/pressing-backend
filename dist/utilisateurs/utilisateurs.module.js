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
exports.UtilisateursModule = exports.UtilisateursController = exports.UtilisateursService = exports.ReinitialiserMdpDto = exports.ModifierUtilisateurDto = exports.CreerUtilisateurDto = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = require("bcryptjs");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const reponse_1 = require("../common/reponse");
const matricule_1 = require("../common/matricule");
const menus_1 = require("../common/menus");
const abonnement_1 = require("../common/abonnement");
const auth_dto_1 = require("../auth/auth.dto");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
class ChampsUtilisateurDto {
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le nom est obligatoire' }),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], ChampsUtilisateurDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], ChampsUtilisateurDto.prototype, "prenoms", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], ChampsUtilisateurDto.prototype, "telephone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)({}, { message: 'Adresse e-mail invalide' }),
    (0, class_validator_1.MaxLength)(180),
    __metadata("design:type", String)
], ChampsUtilisateurDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], ChampsUtilisateurDto.prototype, "remiseMaxPct", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Choisissez au moins un rôle' }),
    (0, class_validator_1.IsInt)({ each: true }),
    __metadata("design:type", Array)
], ChampsUtilisateurDto.prototype, "roleIds", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsInt)({ each: true }),
    __metadata("design:type", Array)
], ChampsUtilisateurDto.prototype, "agenceIds", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsIn)(menus_1.CODES_MENUS, { each: true, message: 'Menu inconnu' }),
    __metadata("design:type", Array)
], ChampsUtilisateurDto.prototype, "menus", void 0);
class CreerUtilisateurDto extends ChampsUtilisateurDto {
}
exports.CreerUtilisateurDto = CreerUtilisateurDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le nom est obligatoire' }),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], CreerUtilisateurDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Choisissez au moins un rôle' }),
    (0, class_validator_1.IsInt)({ each: true }),
    __metadata("design:type", Array)
], CreerUtilisateurDto.prototype, "roleIds", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(auth_dto_1.REGLE_MOT_DE_PASSE, { message: auth_dto_1.MESSAGE_MOT_DE_PASSE }),
    __metadata("design:type", String)
], CreerUtilisateurDto.prototype, "motDePasse", void 0);
class ModifierUtilisateurDto extends ChampsUtilisateurDto {
}
exports.ModifierUtilisateurDto = ModifierUtilisateurDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ModifierUtilisateurDto.prototype, "actif", void 0);
class ReinitialiserMdpDto {
}
exports.ReinitialiserMdpDto = ReinitialiserMdpDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(auth_dto_1.REGLE_MOT_DE_PASSE, { message: auth_dto_1.MESSAGE_MOT_DE_PASSE }),
    __metadata("design:type", String)
], ReinitialiserMdpDto.prototype, "motDePasse", void 0);
const SELECTION = {
    id: true,
    matricule: true,
    nom: true,
    prenoms: true,
    telephone: true,
    email: true,
    actif: true,
    doitChangerMdp: true,
    remiseMaxPct: true,
    derniereConnexion: true,
    bloqueJusquA: true,
    creeLe: true,
    modifieLe: true,
    photoCle: true,
    utilisateursMenus: { select: { menuCode: true } },
    utilisateursRoles: { select: { role: { select: { id: true, code: true, libelle: true } } } },
    utilisateursAgences: { select: { agence: { select: { id: true, code: true, nom: true } } } },
};
let UtilisateursService = class UtilisateursService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async lister(u) {
        const liste = await this.prisma.utilisateur.findMany({
            where: { pressingId: (0, utilisateur_connecte_1.exigerPressing)(u) },
            select: SELECTION,
            orderBy: [{ actif: 'desc' }, { nom: 'asc' }],
        });
        return liste.map(aplatir);
    }
    async creer(u, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        await (0, abonnement_1.verifierLimiteUtilisateurs)(this.prisma, pressingId);
        await this.verifierRolesEtAgences(pressingId, dto.roleIds, dto.agenceIds);
        const cree = await this.prisma.$transaction(async (tx) => {
            const matricule = await (0, matricule_1.prochainMatricule)(tx, pressingId);
            return tx.utilisateur.create({
                data: {
                    pressingId,
                    matricule,
                    nom: dto.nom,
                    prenoms: dto.prenoms,
                    telephone: dto.telephone,
                    email: dto.email,
                    remiseMaxPct: dto.remiseMaxPct ?? 0,
                    motDePasseHash: await bcrypt.hash(dto.motDePasse, 10),
                    doitChangerMdp: true,
                    utilisateursRoles: { create: dto.roleIds.map((roleId) => ({ roleId, pressingId })) },
                    utilisateursAgences: { create: (dto.agenceIds ?? []).map((agenceId) => ({ agenceId, pressingId })) },
                    utilisateursMenus: { create: [...new Set(dto.menus ?? [])].map((menuCode) => ({ menuCode, pressingId })) },
                },
                select: SELECTION,
            });
        });
        await this.audit.enregistrer({
            pressingId,
            utilisateurId: u.id,
            action: 'CREATION',
            entite: 'Utilisateur',
            entiteId: String(cree.id),
            details: { matricule: cree.matricule, roleIds: dto.roleIds, agenceIds: dto.agenceIds, menus: dto.menus },
        });
        return aplatir(cree);
    }
    async modifier(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const existant = await this.prisma.utilisateur.findFirst({ where: { id, pressingId } });
        if (!existant)
            throw new common_1.NotFoundException('Utilisateur introuvable');
        await this.verifierRolesEtAgences(pressingId, dto.roleIds, dto.agenceIds);
        if (id === u.id) {
            if (dto.actif === false)
                throw new common_1.BadRequestException('Vous ne pouvez pas désactiver votre propre compte.');
            if (dto.roleIds && u.roles.some((r) => r.code === permissions_1.ROLE_TOUTES_AGENCES)) {
                const roles = await this.prisma.role.findMany({ where: { id: { in: dto.roleIds } } });
                if (!roles.some((r) => r.code === permissions_1.ROLE_TOUTES_AGENCES)) {
                    throw new common_1.BadRequestException('Vous ne pouvez pas retirer votre propre rôle de gérant.');
                }
            }
        }
        if (dto.actif === true && !existant.actif)
            await (0, abonnement_1.verifierLimiteUtilisateurs)(this.prisma, pressingId);
        const { roleIds, agenceIds, menus, ...champs } = dto;
        const modifie = await this.prisma.$transaction(async (tx) => {
            if (roleIds) {
                await tx.utilisateurRole.deleteMany({ where: { utilisateurId: id } });
                await tx.utilisateurRole.createMany({ data: roleIds.map((roleId) => ({ utilisateurId: id, roleId, pressingId })) });
            }
            if (agenceIds) {
                await tx.utilisateurAgence.deleteMany({ where: { utilisateurId: id } });
                await tx.utilisateurAgence.createMany({ data: agenceIds.map((agenceId) => ({ utilisateurId: id, agenceId, pressingId })) });
            }
            if (menus !== undefined) {
                await tx.utilisateurMenu.deleteMany({ where: { utilisateurId: id } });
                const codes = [...new Set(menus ?? [])];
                if (codes.length)
                    await tx.utilisateurMenu.createMany({ data: codes.map((menuCode) => ({ utilisateurId: id, menuCode, pressingId })) });
            }
            return tx.utilisateur.update({ where: { id }, data: champs, select: SELECTION });
        });
        if (dto.actif === false) {
            await this.prisma.jetonRenouvellement.updateMany({ where: { utilisateurId: id, revoqueLe: null }, data: { revoqueLe: new Date() } });
        }
        await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'Utilisateur', entiteId: String(id), details: dto });
        return aplatir(modifie);
    }
    async reinitialiserMotDePasse(u, id, motDePasse) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const existant = await this.prisma.utilisateur.findFirst({ where: { id, pressingId } });
        if (!existant)
            throw new common_1.NotFoundException('Utilisateur introuvable');
        await this.prisma.utilisateur.update({
            where: { id },
            data: { motDePasseHash: await bcrypt.hash(motDePasse, 10), doitChangerMdp: true, echecsConnexion: 0, bloqueJusquA: null },
        });
        await this.prisma.jetonRenouvellement.updateMany({ where: { utilisateurId: id, revoqueLe: null }, data: { revoqueLe: new Date() } });
        await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'REINITIALISATION_MOT_DE_PASSE', entite: 'Utilisateur', entiteId: String(id) });
    }
    async verifierRolesEtAgences(pressingId, roleIds, agenceIds) {
        if (roleIds?.length) {
            const nombre = await this.prisma.role.count({
                where: { id: { in: roleIds }, OR: [{ pressingId }, { pressingId: null }] },
            });
            if (nombre !== new Set(roleIds).size)
                throw new common_1.BadRequestException('Rôle invalide.');
        }
        if (agenceIds?.length) {
            const nombre = await this.prisma.agence.count({ where: { id: { in: agenceIds }, pressingId } });
            if (nombre !== new Set(agenceIds).size)
                throw new common_1.BadRequestException('Agence invalide.');
        }
    }
};
exports.UtilisateursService = UtilisateursService;
exports.UtilisateursService = UtilisateursService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], UtilisateursService);
function aplatir(u) {
    const { utilisateursRoles, utilisateursAgences, utilisateursMenus, photoCle, modifieLe, ...reste } = u;
    return {
        ...reste,
        roles: utilisateursRoles.map((ur) => ur.role),
        agences: utilisateursAgences.map((ua) => ua.agence),
        menus: utilisateursMenus.length ? utilisateursMenus.map((m) => m.menuCode) : null,
        aPhoto: !!photoCle,
        photoVersion: photoCle ? modifieLe.getTime() : null,
    };
}
let UtilisateursController = class UtilisateursController {
    constructor(service) {
        this.service = service;
    }
    lister(u) {
        return this.service.lister(u);
    }
    async creer(dto, u) {
        const cree = await this.service.creer(u, dto);
        return (0, reponse_1.avecMessage)(cree, `Utilisateur créé. Matricule de connexion : ${cree.matricule}`);
    }
    async modifier(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifier(u, id, dto), 'Utilisateur modifié');
    }
    async reinitialiser(id, dto, u) {
        await this.service.reinitialiserMotDePasse(u, id, dto.motDePasse);
        return (0, reponse_1.avecMessage)(null, 'Mot de passe réinitialisé. Il devra être changé à la prochaine connexion.');
    }
};
exports.UtilisateursController = UtilisateursController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UtilisateursController.prototype, "lister", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreerUtilisateurDto, Object]),
    __metadata("design:returntype", Promise)
], UtilisateursController.prototype, "creer", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ModifierUtilisateurDto, Object]),
    __metadata("design:returntype", Promise)
], UtilisateursController.prototype, "modifier", null);
__decorate([
    (0, common_1.Post)(':id/mot-de-passe'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ReinitialiserMdpDto, Object]),
    __metadata("design:returntype", Promise)
], UtilisateursController.prototype, "reinitialiser", null);
exports.UtilisateursController = UtilisateursController = __decorate([
    (0, common_1.Controller)('utilisateurs'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.UTILISATEURS_GERER.code),
    __metadata("design:paramtypes", [UtilisateursService])
], UtilisateursController);
let UtilisateursModule = class UtilisateursModule {
};
exports.UtilisateursModule = UtilisateursModule;
exports.UtilisateursModule = UtilisateursModule = __decorate([
    (0, common_1.Module)({ controllers: [UtilisateursController], providers: [UtilisateursService] })
], UtilisateursModule);
//# sourceMappingURL=utilisateurs.module.js.map