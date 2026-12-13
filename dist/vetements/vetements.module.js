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
exports.VetementsModule = exports.VetementsController = exports.VetementsService = exports.ModifierVetementDto = exports.ChangerStatutDto = exports.FiltresAtelierDto = void 0;
const common_1 = require("@nestjs/common");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const reponse_1 = require("../common/reponse");
const production_1 = require("../common/production");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
const photos_module_1 = require("../photos/photos.module");
const COLONNES_ATELIER = [constantes_1.STATUT_VETEMENT.RECEIVED, ...constantes_1.STATUTS_EN_PRODUCTION, constantes_1.STATUT_VETEMENT.ON_HOLD, constantes_1.STATUT_VETEMENT.READY];
const MAX_PAR_COLONNE = 100;
const DELAI_DOUBLE_SCAN_MS = 10_000;
const STATUTS_DEMANDABLES = [constantes_1.STATUT_VETEMENT.RECEIVED, ...constantes_1.STATUTS_EN_PRODUCTION, constantes_1.STATUT_VETEMENT.ON_HOLD, constantes_1.STATUT_VETEMENT.READY];
class FiltresAtelierDto {
}
exports.FiltresAtelierDto = FiltresAtelierDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], FiltresAtelierDto.prototype, "agenceId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], FiltresAtelierDto.prototype, "prestationId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(Object.values(constantes_1.PRIORITE)),
    __metadata("design:type", String)
], FiltresAtelierDto.prototype, "priorite", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], FiltresAtelierDto.prototype, "recherche", void 0);
class ChangerStatutDto {
}
exports.ChangerStatutDto = ChangerStatutDto;
__decorate([
    (0, class_validator_1.IsIn)(STATUTS_DEMANDABLES, { message: 'Statut inconnu' }),
    __metadata("design:type", String)
], ChangerStatutDto.prototype, "nouveauStatut", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], ChangerStatutDto.prototype, "commentaire", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['SCAN', 'MANUEL']),
    __metadata("design:type", String)
], ChangerStatutDto.prototype, "source", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], ChangerStatutDto.prototype, "emplacement", void 0);
class ModifierVetementDto {
}
exports.ModifierVetementDto = ModifierVetementDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], ModifierVetementDto.prototype, "emplacement", void 0);
let VetementsService = class VetementsService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async atelier(u, f) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        if (f.agenceId)
            (0, utilisateur_connecte_1.verifierAccesAgence)(u, f.agenceId);
        const where = {
            pressingId,
            statut: { in: COLONNES_ATELIER },
            prestationId: f.prestationId,
            commande: {
                agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds },
                statut: { not: constantes_1.STATUT_COMMANDE.CANCELLED },
                priorite: f.priorite,
            },
        };
        const texte = f.recherche?.trim();
        if (texte)
            where.OR = [{ code: { contains: texte } }, { commande: { numero: { contains: texte } } }];
        const [comptes, vetements] = await Promise.all([
            this.prisma.vetement.groupBy({ by: ['statut'], where, _count: true }),
            this.prisma.vetement.findMany({
                where,
                orderBy: [{ commande: { priorite: 'asc' } }, { commande: { retraitPrevuLe: 'asc' } }, { code: 'asc' }],
                take: MAX_PAR_COLONNE * COLONNES_ATELIER.length,
                select: {
                    id: true, code: true, libelle: true, statut: true, statutDepuis: true, motifBlocage: true, emplacement: true,
                    couleur: true, circuit: true,
                    prestation: { select: { nom: true } },
                    commande: { select: { id: true, numero: true, priorite: true, retraitPrevuLe: true, agence: { select: { nom: true } } } },
                },
            }),
        ]);
        const avantBlocage = await this.statutsAvantBlocage(vetements.filter((v) => v.statut === constantes_1.STATUT_VETEMENT.ON_HOLD).map((v) => v.id));
        const total = new Map(comptes.map((c) => [c.statut, c._count]));
        return {
            colonnes: COLONNES_ATELIER.map((statut) => ({
                statut,
                total: total.get(statut) ?? 0,
                vetements: vetements
                    .filter((v) => v.statut === statut)
                    .slice(0, MAX_PAR_COLONNE)
                    .map(({ circuit, ...v }) => ({
                    ...v,
                    etapeSuivante: (0, production_1.etapeSuivante)(circuit, v.statut),
                    statutAvantBlocage: avantBlocage.get(v.id) ?? null,
                })),
            })),
        };
    }
    async statutsAvantBlocage(ids) {
        if (ids.length === 0)
            return new Map();
        const blocages = await this.prisma.evenementProduction.findMany({
            where: { vetementId: { in: ids }, nouveauStatut: constantes_1.STATUT_VETEMENT.ON_HOLD, NOT: { ancienStatut: constantes_1.STATUT_VETEMENT.ON_HOLD } },
            orderBy: { survenuLe: 'desc' },
            select: { vetementId: true, ancienStatut: true },
        });
        const resultat = new Map();
        for (const b of blocages)
            if (!resultat.has(b.vetementId) && b.ancienStatut)
                resultat.set(b.vetementId, b.ancienStatut);
        return resultat;
    }
    async charger(u, id) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const v = await this.prisma.vetement.findFirst({
            where: { id, pressingId },
            include: { commande: { select: { id: true, numero: true, agenceId: true, statut: true } } },
        });
        if (!v)
            throw new common_1.NotFoundException('Vêtement introuvable');
        if (!u.agenceIds.includes(v.commande.agenceId)) {
            throw new common_1.ForbiddenException("Ce vêtement appartient à une agence à laquelle vous n'avez pas accès.");
        }
        return v;
    }
    async fiche(u, id) {
        await this.charger(u, id);
        const v = await this.prisma.vetement.findUniqueOrThrow({
            where: { id },
            include: {
                typeVetement: { select: { nom: true } },
                prestation: { select: { nom: true } },
                qrCodes: { where: { actif: true }, select: { jeton: true } },
                commande: {
                    select: {
                        id: true, numero: true, statut: true, priorite: true, deposeLe: true, retraitPrevuLe: true, observations: true,
                        agence: { select: { id: true, nom: true } },
                        client: { select: { nomComplet: true } },
                        _count: { select: { vetements: true } },
                    },
                },
                evenements: {
                    orderBy: { survenuLe: 'desc' },
                    take: 200,
                    include: {
                        utilisateur: { select: { matricule: true, nom: true, prenoms: true } },
                        agence: { select: { nom: true } },
                    },
                },
                photos: { orderBy: { creeLe: 'asc' }, select: photos_module_1.CHAMPS_PHOTO },
                reclamations: { orderBy: { creeLe: 'desc' }, select: { id: true, type: true, statut: true, creeLe: true } },
            },
        });
        const { qrCodes, circuit, ...reste } = v;
        const avantBlocage = v.statut === constantes_1.STATUT_VETEMENT.ON_HOLD ? (await this.statutsAvantBlocage([id])).get(id) ?? null : null;
        return {
            ...reste,
            circuit,
            jeton: qrCodes[0]?.jeton ?? null,
            etapes: (0, production_1.etapesDuCircuit)(circuit),
            etapeSuivante: (0, production_1.etapeSuivante)(circuit, v.statut),
            statutAvantBlocage: avantBlocage,
            modifiable: !production_1.STATUTS_FINAUX.includes(v.statut),
        };
    }
    async parCode(u, code) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const v = await this.prisma.vetement.findFirst({
            where: { pressingId, code: code.trim().toUpperCase() },
            select: { id: true, code: true, commande: { select: { agenceId: true } } },
        });
        if (!v)
            throw new common_1.NotFoundException(`Aucun vêtement avec le code ${code.trim().toUpperCase()}`);
        if (!u.agenceIds.includes(v.commande.agenceId)) {
            throw new common_1.ForbiddenException("Ce vêtement appartient à une agence à laquelle vous n'avez pas accès.");
        }
        return { id: v.id, code: v.code };
    }
    async changerStatut(u, id, dto) {
        const v = await this.charger(u, id);
        if (v.commande.statut === constantes_1.STATUT_COMMANDE.CANCELLED)
            throw new common_1.BadRequestException('La commande de ce vêtement est annulée');
        const { retourArriere } = (0, production_1.verifierChangement)(v, dto);
        const commentaire = dto.commentaire?.trim() || null;
        const maintenant = new Date();
        const statutCommande = await this.prisma.$transaction(async (tx) => {
            const maj = await tx.vetement.updateMany({
                where: { id, statut: v.statut },
                data: {
                    statut: dto.nouveauStatut,
                    statutDepuis: maintenant,
                    motifBlocage: dto.nouveauStatut === constantes_1.STATUT_VETEMENT.ON_HOLD ? commentaire : null,
                    ...(dto.emplacement !== undefined ? { emplacement: dto.emplacement.trim() || null } : {}),
                },
            });
            if (maj.count === 0)
                throw new common_1.ConflictException('Le statut de ce vêtement vient de changer. Actualisez la fiche.');
            await tx.evenementProduction.create({
                data: {
                    pressingId: v.pressingId,
                    vetementId: id,
                    utilisateurId: u.id,
                    agenceId: v.commande.agenceId,
                    ancienStatut: v.statut,
                    nouveauStatut: dto.nouveauStatut,
                    source: dto.source ?? 'MANUEL',
                    commentaire,
                    survenuLe: maintenant,
                },
            });
            return (0, production_1.recalculerStatutCommande)(tx, v.commandeId);
        });
        if (dto.nouveauStatut === constantes_1.STATUT_VETEMENT.ON_HOLD || retourArriere) {
            await this.audit.enregistrer({
                pressingId: v.pressingId, utilisateurId: u.id, action: dto.nouveauStatut === constantes_1.STATUT_VETEMENT.ON_HOLD ? 'BLOCAGE' : 'RETOUR_ETAPE',
                entite: 'Vetement', entiteId: id, details: { code: v.code, de: v.statut, vers: dto.nouveauStatut, commentaire },
            });
        }
        return { vetement: await this.fiche(u, id), statutCommande };
    }
    async enregistrerScan(u, id) {
        const v = await this.charger(u, id);
        const dernier = await this.prisma.evenementProduction.findFirst({
            where: { vetementId: id, utilisateurId: u.id, source: 'SCAN' },
            orderBy: { survenuLe: 'desc' },
            select: { survenuLe: true },
        });
        if (dernier && Date.now() - dernier.survenuLe.getTime() < DELAI_DOUBLE_SCAN_MS)
            return { enregistre: false };
        await this.prisma.evenementProduction.create({
            data: {
                pressingId: v.pressingId, vetementId: id, utilisateurId: u.id, agenceId: v.commande.agenceId,
                ancienStatut: v.statut, nouveauStatut: v.statut, source: 'SCAN', commentaire: 'Scan',
            },
        });
        return { enregistre: true };
    }
    async modifier(u, id, dto) {
        const v = await this.charger(u, id);
        if (production_1.STATUTS_FINAUX.includes(v.statut))
            throw new common_1.BadRequestException('Ce vêtement ne peut plus être modifié');
        await this.prisma.vetement.update({ where: { id }, data: { emplacement: dto.emplacement?.trim() || null } });
        return this.fiche(u, id);
    }
};
exports.VetementsService = VetementsService;
exports.VetementsService = VetementsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], VetementsService);
let VetementsController = class VetementsController {
    constructor(service) {
        this.service = service;
    }
    atelier(filtres, u) {
        return this.service.atelier(u, filtres);
    }
    parCode(code, u) {
        return this.service.parCode(u, code);
    }
    fiche(id, u) {
        return this.service.fiche(u, id);
    }
    async changerStatut(id, dto, u) {
        const r = await this.service.changerStatut(u, id, dto);
        return (0, reponse_1.avecMessage)(r, `${r.vetement.code} : statut mis à jour`);
    }
    scan(id, u) {
        return this.service.enregistrerScan(u, id);
    }
    async modifier(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifier(u, id, dto), 'Emplacement enregistré');
    }
};
exports.VetementsController = VetementsController;
__decorate([
    (0, common_1.Get)('atelier'),
    (0, decorateurs_1.CircuitComplet)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.PRODUCTION_VOIR.code),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [FiltresAtelierDto, Object]),
    __metadata("design:returntype", void 0)
], VetementsController.prototype, "atelier", null);
__decorate([
    (0, common_1.Get)('vetements/code/:code'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.PRODUCTION_VOIR.code, permissions_1.PERMISSIONS.COMMANDES_VOIR.code),
    __param(0, (0, common_1.Param)('code')),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], VetementsController.prototype, "parCode", null);
__decorate([
    (0, common_1.Get)('vetements/:id'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.PRODUCTION_VOIR.code, permissions_1.PERMISSIONS.COMMANDES_VOIR.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], VetementsController.prototype, "fiche", null);
__decorate([
    (0, common_1.Post)('vetements/:id/statut'),
    (0, decorateurs_1.CircuitComplet)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.PRODUCTION_MODIFIER.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ChangerStatutDto, Object]),
    __metadata("design:returntype", Promise)
], VetementsController.prototype, "changerStatut", null);
__decorate([
    (0, common_1.Post)('vetements/:id/scans'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.PRODUCTION_VOIR.code, permissions_1.PERMISSIONS.COMMANDES_VOIR.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], VetementsController.prototype, "scan", null);
__decorate([
    (0, common_1.Patch)('vetements/:id'),
    (0, decorateurs_1.CircuitComplet)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.PRODUCTION_MODIFIER.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ModifierVetementDto, Object]),
    __metadata("design:returntype", Promise)
], VetementsController.prototype, "modifier", null);
exports.VetementsController = VetementsController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [VetementsService])
], VetementsController);
let VetementsModule = class VetementsModule {
};
exports.VetementsModule = VetementsModule;
exports.VetementsModule = VetementsModule = __decorate([
    (0, common_1.Module)({ controllers: [VetementsController], providers: [VetementsService] })
], VetementsModule);
//# sourceMappingURL=vetements.module.js.map