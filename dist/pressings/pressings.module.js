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
exports.PressingsModule = exports.PressingsController = exports.PressingsService = exports.NouvelAbonnementDto = exports.ProlongerEssaiDto = exports.MotifDto = exports.CreerPressingDto = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = require("bcryptjs");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const abonnement_1 = require("../common/abonnement");
const reponse_1 = require("../common/reponse");
const fonctionnalites_1 = require("../common/fonctionnalites");
const matricule_1 = require("../common/matricule");
const auth_dto_1 = require("../auth/auth.dto");
const decorateurs_1 = require("../auth/decorateurs");
const FRAIS_MESSAGE = { message: "Frais d'acquisition invalides" };
class AgenceInitialeDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[A-Za-z0-9]{2,10}$/, { message: "Code d'agence : 2 à 10 lettres ou chiffres" }),
    __metadata("design:type", String)
], AgenceInitialeDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: "Le nom de l'agence est obligatoire" }),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], AgenceInitialeDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], AgenceInitialeDto.prototype, "adresse", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], AgenceInitialeDto.prototype, "telephone", void 0);
class GerantInitialDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le nom du gérant est obligatoire' }),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], GerantInitialDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], GerantInitialDto.prototype, "prenoms", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], GerantInitialDto.prototype, "telephone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)({}, { message: 'E-mail du gérant invalide' }),
    __metadata("design:type", String)
], GerantInitialDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(auth_dto_1.REGLE_MOT_DE_PASSE, { message: auth_dto_1.MESSAGE_MOT_DE_PASSE }),
    __metadata("design:type", String)
], GerantInitialDto.prototype, "motDePasse", void 0);
class InfosPressingDto {
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", String)
], InfosPressingDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], InfosPressingDto.prototype, "raisonSociale", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], InfosPressingDto.prototype, "telephone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)({}, { message: 'Adresse e-mail invalide' }),
    __metadata("design:type", String)
], InfosPressingDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], InfosPressingDto.prototype, "adresse", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(Object.values(constantes_1.MODE_CIRCUIT), { message: 'Circuit inconnu' }),
    __metadata("design:type", String)
], InfosPressingDto.prototype, "modeCircuit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(Object.values(constantes_1.TYPE_IMPRIMANTE), { message: "Type d'imprimante inconnu" }),
    __metadata("design:type", String)
], InfosPressingDto.prototype, "typeImprimante", void 0);
class CreerPressingDto extends InfosPressingDto {
}
exports.CreerPressingDto = CreerPressingDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[A-Za-z]{2,6}$/, { message: 'Le code du pressing doit faire 2 à 6 lettres (ex. PSC)' }),
    __metadata("design:type", String)
], CreerPressingDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le nom du pressing est obligatoire' }),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", String)
], CreerPressingDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)({ message: "Choisissez une formule d'abonnement" }),
    __metadata("design:type", Number)
], CreerPressingDto.prototype, "formuleId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreerPressingDto.prototype, "finAbonnementLe", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, FRAIS_MESSAGE),
    (0, class_validator_1.Min)(0, FRAIS_MESSAGE),
    (0, class_validator_1.Max)(100_000_000),
    __metadata("design:type", Number)
], CreerPressingDto.prototype, "fraisAcquisition", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)({}, { message: "Date de fin d'essai invalide" }),
    __metadata("design:type", String)
], CreerPressingDto.prototype, "finEssaiLe", void 0);
__decorate([
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => AgenceInitialeDto),
    __metadata("design:type", AgenceInitialeDto)
], CreerPressingDto.prototype, "agence", void 0);
__decorate([
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => GerantInitialDto),
    __metadata("design:type", GerantInitialDto)
], CreerPressingDto.prototype, "gerant", void 0);
class MotifDto {
}
exports.MotifDto = MotifDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le motif est obligatoire' }),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], MotifDto.prototype, "motif", void 0);
class ProlongerEssaiDto {
}
exports.ProlongerEssaiDto = ProlongerEssaiDto;
__decorate([
    (0, class_validator_1.IsDateString)({}, { message: "Date de fin d'essai invalide" }),
    __metadata("design:type", String)
], ProlongerEssaiDto.prototype, "finEssaiLe", void 0);
class NouvelAbonnementDto {
}
exports.NouvelAbonnementDto = NouvelAbonnementDto;
__decorate([
    (0, class_validator_1.IsInt)({ message: 'Formule invalide' }),
    __metadata("design:type", Number)
], NouvelAbonnementDto.prototype, "formuleId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, FRAIS_MESSAGE),
    (0, class_validator_1.Min)(0, FRAIS_MESSAGE),
    (0, class_validator_1.Max)(100_000_000),
    __metadata("design:type", Number)
], NouvelAbonnementDto.prototype, "fraisAcquisition", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], NouvelAbonnementDto.prototype, "debutLe", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], NouvelAbonnementDto.prototype, "finLe", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], NouvelAbonnementDto.prototype, "notes", void 0);
let PressingsService = class PressingsService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async lister() {
        const maintenant = new Date();
        const commandesDuMois = await this.prisma.commande.groupBy({
            by: ['pressingId'],
            where: { deposeLe: { gte: (0, abonnement_1.debutDuMois)(maintenant) }, statut: { not: constantes_1.STATUT_COMMANDE.CANCELLED } },
            _count: true,
        });
        const parPressing = new Map(commandesDuMois.map((c) => [c.pressingId, c._count]));
        const pressings = await this.prisma.pressing.findMany({
            orderBy: { nom: 'asc' },
            include: {
                _count: { select: { agences: { where: { actif: true } }, utilisateurs: { where: { actif: true } }, commandes: true } },
                abonnements: { orderBy: { debutLe: 'desc' }, take: 1, include: { formule: { select: { code: true, libelle: true } } } },
            },
        });
        return pressings.map(({ abonnements, _count, ...p }) => {
            const abonnement = abonnements[0] ?? null;
            const abonnementValide = !!abonnement &&
                abonnement.statut === constantes_1.STATUT_ABONNEMENT.ACTIF &&
                abonnement.debutLe <= maintenant &&
                (!abonnement.finLe || abonnement.finLe >= maintenant);
            return {
                ...p,
                nombres: { ..._count, commandesDuMois: parPressing.get(p.id) ?? 0 },
                abonnement: abonnement && (0, fonctionnalites_1.avecFonctionnalites)(abonnement),
                abonnementValide,
            };
        });
    }
    async creer(admin, dto) {
        let formule = null;
        const finEssaiLe = dto.finEssaiLe ? new Date(dto.finEssaiLe) : null;
        if (finEssaiLe && finEssaiLe <= new Date()) {
            throw new common_1.BadRequestException("La fin de la période d'essai doit être dans le futur");
        }
        if ((0, abonnement_1.abonnementsActifs)()) {
            if (!dto.formuleId)
                throw new common_1.BadRequestException("Choisissez une formule d'abonnement");
            formule = await this.prisma.formuleAbonnement.findFirst({ where: { id: dto.formuleId, actif: true } });
            if (!formule)
                throw new common_1.BadRequestException("Formule d'abonnement invalide");
        }
        const resultat = await this.prisma.$transaction(async (tx) => {
            const pressing = await tx.pressing.create({
                data: {
                    code: dto.code.toUpperCase(),
                    nom: dto.nom,
                    raisonSociale: dto.raisonSociale,
                    telephone: dto.telephone,
                    email: dto.email,
                    adresse: dto.adresse,
                    modeCircuit: dto.modeCircuit ?? constantes_1.MODE_CIRCUIT.SIMPLE,
                    typeImprimante: dto.typeImprimante ?? constantes_1.TYPE_IMPRIMANTE.THERMIQUE,
                    finEssaiLe,
                },
            });
            const agence = await tx.agence.create({
                data: { ...dto.agence, code: dto.agence.code.toUpperCase(), pressingId: pressing.id },
            });
            const roleGerant = await tx.role.findFirstOrThrow({ where: { pressingId: null, code: 'GERANT' } });
            const matricule = await (0, matricule_1.prochainMatricule)(tx, pressing.id);
            const gerant = await tx.utilisateur.create({
                data: {
                    pressingId: pressing.id,
                    matricule,
                    nom: dto.gerant.nom,
                    prenoms: dto.gerant.prenoms,
                    telephone: dto.gerant.telephone,
                    email: dto.gerant.email,
                    motDePasseHash: await bcrypt.hash(dto.gerant.motDePasse, 10),
                    doitChangerMdp: true,
                    remiseMaxPct: 100,
                    utilisateursRoles: { create: { roleId: roleGerant.id, pressingId: pressing.id } },
                },
                select: { id: true, matricule: true },
            });
            if (formule)
                await tx.abonnement.create({
                    data: {
                        pressingId: pressing.id,
                        formuleId: formule.id,
                        ...(0, abonnement_1.conditionsFormule)(formule),
                        fraisAcquisition: dto.fraisAcquisition ?? formule.fraisAcquisition,
                        debutLe: new Date(),
                        finLe: dto.finAbonnementLe ? new Date(dto.finAbonnementLe) : null,
                    },
                });
            return { pressing, agence, gerant };
        });
        await this.audit.enregistrer({
            pressingId: resultat.pressing.id,
            utilisateurId: admin.id,
            action: 'CREATION_PRESSING',
            entite: 'Pressing',
            entiteId: String(resultat.pressing.id),
            details: { code: resultat.pressing.code, circuit: resultat.pressing.modeCircuit, imprimante: resultat.pressing.typeImprimante, formule: formule?.code, gerant: resultat.gerant.matricule, finEssaiLe: dto.finEssaiLe },
        });
        return resultat;
    }
    async modifier(admin, id, dto) {
        await this.trouver(id);
        const pressing = await this.prisma.pressing.update({ where: { id }, data: dto });
        await this.audit.enregistrer({ pressingId: id, utilisateurId: admin.id, action: 'MODIFICATION', entite: 'Pressing', entiteId: String(id), details: dto });
        return pressing;
    }
    async changerStatut(admin, id, statut, motif) {
        const pressing = await this.trouver(id);
        if (pressing.statut === statut)
            return pressing;
        const modifie = await this.prisma.pressing.update({ where: { id }, data: { statut } });
        await this.audit.enregistrer({
            pressingId: id,
            utilisateurId: admin.id,
            action: statut === constantes_1.STATUT_PRESSING.SUSPENDU ? 'SUSPENSION' : 'REACTIVATION',
            entite: 'Pressing',
            entiteId: String(id),
            details: { ancienStatut: pressing.statut, motif },
        });
        return modifie;
    }
    async prolongerEssai(admin, id, dto) {
        const pressing = await this.trouver(id);
        const finEssaiLe = new Date(dto.finEssaiLe);
        if (finEssaiLe <= new Date())
            throw new common_1.BadRequestException("La fin de la période d'essai doit être dans le futur");
        const modifie = await this.prisma.pressing.update({ where: { id }, data: { finEssaiLe } });
        await this.audit.enregistrer({
            pressingId: id,
            utilisateurId: admin.id,
            action: 'ESSAI_PROLONGE',
            entite: 'Pressing',
            entiteId: String(id),
            details: { ancienneFin: pressing.finEssaiLe, nouvelleFin: finEssaiLe },
        });
        return modifie;
    }
    async terminerEssai(admin, id) {
        const pressing = await this.trouver(id);
        if (!pressing.finEssaiLe)
            return pressing;
        const modifie = await this.prisma.pressing.update({ where: { id }, data: { finEssaiLe: null } });
        await this.audit.enregistrer({
            pressingId: id,
            utilisateurId: admin.id,
            action: 'ESSAI_CONVERTI',
            entite: 'Pressing',
            entiteId: String(id),
            details: { ancienneFin: pressing.finEssaiLe },
        });
        return modifie;
    }
    async ajouterAbonnement(admin, id, dto) {
        await this.trouver(id);
        const formule = await this.prisma.formuleAbonnement.findFirst({ where: { id: dto.formuleId, actif: true } });
        const dejaAbonne = (await this.prisma.abonnement.count({ where: { pressingId: id } })) > 0;
        if (!formule)
            throw new common_1.BadRequestException("Formule d'abonnement invalide ou désactivée");
        const debutLe = new Date(dto.debutLe);
        const finLe = dto.finLe ? new Date(dto.finLe) : null;
        if (finLe && finLe <= debutLe)
            throw new common_1.BadRequestException('La date de fin doit être après la date de début');
        const abonnement = await this.prisma.$transaction(async (tx) => {
            await tx.abonnement.updateMany({
                where: { pressingId: id, statut: constantes_1.STATUT_ABONNEMENT.ACTIF },
                data: { statut: constantes_1.STATUT_ABONNEMENT.EXPIRE },
            });
            return tx.abonnement.create({
                data: {
                    pressingId: id, formuleId: formule.id, ...(0, abonnement_1.conditionsFormule)(formule),
                    fraisAcquisition: dto.fraisAcquisition ?? (dejaAbonne ? 0 : formule.fraisAcquisition),
                    debutLe, finLe, notes: dto.notes,
                },
                include: { formule: { select: { code: true, libelle: true } } },
            });
        });
        await this.audit.enregistrer({ pressingId: id, utilisateurId: admin.id, action: 'NOUVEL_ABONNEMENT', entite: 'Abonnement', entiteId: String(abonnement.id), details: dto });
        return (0, fonctionnalites_1.avecFonctionnalites)(abonnement);
    }
    async trouver(id) {
        const pressing = await this.prisma.pressing.findUnique({ where: { id } });
        if (!pressing)
            throw new common_1.NotFoundException('Pressing introuvable');
        return pressing;
    }
};
exports.PressingsService = PressingsService;
exports.PressingsService = PressingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], PressingsService);
let PressingsController = class PressingsController {
    constructor(service, prisma) {
        this.service = service;
        this.prisma = prisma;
    }
    lister() {
        return this.service.lister();
    }
    async creer(dto, u) {
        const r = await this.service.creer(u, dto);
        return (0, reponse_1.avecMessage)(r, `Pressing créé. Matricule du gérant : ${r.gerant.matricule}`);
    }
    async modifier(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifier(u, id, dto), 'Pressing modifié');
    }
    async suspendre(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.changerStatut(u, id, constantes_1.STATUT_PRESSING.SUSPENDU, dto.motif), 'Pressing suspendu');
    }
    async reactiver(id, u) {
        return (0, reponse_1.avecMessage)(await this.service.changerStatut(u, id, constantes_1.STATUT_PRESSING.ACTIF), 'Pressing réactivé');
    }
    async prolongerEssai(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.prolongerEssai(u, id, dto), "Période d'essai prolongée");
    }
    async terminerEssai(id, u) {
        return (0, reponse_1.avecMessage)(await this.service.terminerEssai(u, id), 'Pressing passé en client');
    }
    async abonnement(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.ajouterAbonnement(u, id, dto), 'Abonnement enregistré');
    }
};
exports.PressingsController = PressingsController;
__decorate([
    (0, common_1.Get)('pressings'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PressingsController.prototype, "lister", null);
__decorate([
    (0, common_1.Post)('pressings'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreerPressingDto, Object]),
    __metadata("design:returntype", Promise)
], PressingsController.prototype, "creer", null);
__decorate([
    (0, common_1.Patch)('pressings/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, InfosPressingDto, Object]),
    __metadata("design:returntype", Promise)
], PressingsController.prototype, "modifier", null);
__decorate([
    (0, common_1.Post)('pressings/:id/suspendre'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, MotifDto, Object]),
    __metadata("design:returntype", Promise)
], PressingsController.prototype, "suspendre", null);
__decorate([
    (0, common_1.Post)('pressings/:id/reactiver'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], PressingsController.prototype, "reactiver", null);
__decorate([
    (0, common_1.Post)('pressings/:id/essai'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ProlongerEssaiDto, Object]),
    __metadata("design:returntype", Promise)
], PressingsController.prototype, "prolongerEssai", null);
__decorate([
    (0, common_1.Post)('pressings/:id/fin-essai'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], PressingsController.prototype, "terminerEssai", null);
__decorate([
    (0, common_1.Post)('pressings/:id/abonnements'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.PLATEFORME_ABONNEMENTS.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, NouvelAbonnementDto, Object]),
    __metadata("design:returntype", Promise)
], PressingsController.prototype, "abonnement", null);
exports.PressingsController = PressingsController = __decorate([
    (0, common_1.Controller)('admin'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.PLATEFORME_PRESSINGS.code),
    __metadata("design:paramtypes", [PressingsService,
        prisma_service_1.PrismaService])
], PressingsController);
let PressingsModule = class PressingsModule {
};
exports.PressingsModule = PressingsModule;
exports.PressingsModule = PressingsModule = __decorate([
    (0, common_1.Module)({ controllers: [PressingsController], providers: [PressingsService] })
], PressingsModule);
//# sourceMappingURL=pressings.module.js.map