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
exports.ReclamationsModule = exports.ReclamationsController = exports.ReclamationsService = exports.SuiviReclamationDto = exports.CreerReclamationDto = exports.RechercheReclamationsDto = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const reponse_1 = require("../common/reponse");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
const photos_module_1 = require("../photos/photos.module");
const S = constantes_1.STATUT_RECLAMATION;
const TAILLE_PAGE = 50;
const personne = { select: { id: true, matricule: true, nom: true, prenoms: true } };
const TRANSITIONS = {
    [S.OUVERTE]: [S.EN_COURS, S.RESOLUE, S.REJETEE],
    [S.EN_COURS]: [S.RESOLUE, S.REJETEE],
    [S.RESOLUE]: [S.CLOTUREE, S.EN_COURS],
    [S.REJETEE]: [S.CLOTUREE, S.EN_COURS],
    [S.CLOTUREE]: [],
};
const LIBELLE_STATUT = {
    OUVERTE: 'Ouverte', EN_COURS: 'En cours', RESOLUE: 'Résolue', REJETEE: 'Rejetée', CLOTUREE: 'Clôturée',
};
class RechercheReclamationsDto {
}
exports.RechercheReclamationsDto = RechercheReclamationsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([...Object.values(S), 'ACTIVES']),
    __metadata("design:type", String)
], RechercheReclamationsDto.prototype, "statut", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(Object.values(constantes_1.TYPE_RECLAMATION)),
    __metadata("design:type", String)
], RechercheReclamationsDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RechercheReclamationsDto.prototype, "agenceId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RechercheReclamationsDto.prototype, "commandeId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RechercheReclamationsDto.prototype, "clientId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RechercheReclamationsDto.prototype, "du", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RechercheReclamationsDto.prototype, "au", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], RechercheReclamationsDto.prototype, "recherche", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], RechercheReclamationsDto.prototype, "page", void 0);
class CreerReclamationDto {
}
exports.CreerReclamationDto = CreerReclamationDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], CreerReclamationDto.prototype, "commandeId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], CreerReclamationDto.prototype, "vetementId", void 0);
__decorate([
    (0, class_validator_1.IsIn)(Object.values(constantes_1.TYPE_RECLAMATION), { message: 'Type de réclamation inconnu' }),
    __metadata("design:type", String)
], CreerReclamationDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(5, { message: 'Décrivez la réclamation (5 caractères au moins)' }),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], CreerReclamationDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], CreerReclamationDto.prototype, "responsableId", void 0);
class SuiviReclamationDto {
}
exports.SuiviReclamationDto = SuiviReclamationDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(Object.values(S)),
    __metadata("design:type", String)
], SuiviReclamationDto.prototype, "statut", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], SuiviReclamationDto.prototype, "commentaire", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], SuiviReclamationDto.prototype, "decision", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], SuiviReclamationDto.prototype, "responsableId", void 0);
function periode(du, au) {
    if (!du && !au)
        return undefined;
    const fin = au ? new Date(au) : undefined;
    if (fin)
        fin.setUTCHours(23, 59, 59, 999);
    return { gte: du ? new Date(du) : undefined, lte: fin };
}
const estDoublonActif = (e) => e instanceof client_1.Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
let ReclamationsService = class ReclamationsService {
    constructor(prisma, audit, photos) {
        this.prisma = prisma;
        this.audit = audit;
        this.photos = photos;
    }
    async lister(u, f) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        if (f.agenceId)
            (0, utilisateur_connecte_1.verifierAccesAgence)(u, f.agenceId);
        const recherche = f.recherche?.trim();
        const chiffres = recherche?.replace(/\D/g, '');
        const base = {
            pressingId,
            type: f.type,
            creeLe: periode(f.du, f.au),
            commandeId: f.commandeId,
            commande: {
                agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds },
                clientId: f.clientId,
                ...(recherche
                    ? {
                        OR: [
                            { numero: { contains: recherche } },
                            { client: { nomComplet: { contains: recherche } } },
                            ...(chiffres && chiffres.length >= 4 ? [{ client: { telephone: { contains: chiffres } } }] : []),
                        ],
                    }
                    : {}),
            },
        };
        const where = {
            ...base,
            statut: f.statut === 'ACTIVES' ? { in: constantes_1.STATUTS_RECLAMATION_ACTIFS } : f.statut,
        };
        const page = f.page ?? 1;
        const [total, elements, parStatut] = await Promise.all([
            this.prisma.reclamation.count({ where }),
            this.prisma.reclamation.findMany({
                where,
                orderBy: { creeLe: 'desc' },
                skip: (page - 1) * TAILLE_PAGE,
                take: TAILLE_PAGE,
                select: {
                    id: true, type: true, statut: true, description: true, creeLe: true, clotureeLe: true,
                    commande: { select: { id: true, numero: true, client: { select: { id: true, nomComplet: true } } } },
                    vetement: { select: { id: true, code: true, libelle: true } },
                    agence: { select: { id: true, nom: true } },
                    responsable: personne,
                    _count: { select: { photos: true } },
                },
            }),
            this.prisma.reclamation.groupBy({ by: ['statut'], where: base, _count: true }),
        ]);
        return {
            elements, total, page, taille: TAILLE_PAGE,
            parStatut: Object.fromEntries(parStatut.map((s) => [s.statut, s._count])),
        };
    }
    async responsables(u) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        return this.prisma.utilisateur.findMany({
            where: {
                pressingId, actif: true,
                utilisateursRoles: {
                    some: { role: { rolesPermissions: { some: { permission: { code: permissions_1.PERMISSIONS.RECLAMATIONS_GERER.code } } } } },
                },
            },
            orderBy: [{ nom: 'asc' }, { prenoms: 'asc' }],
            select: personne.select,
        });
    }
    async charger(u, id) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const r = await this.prisma.reclamation.findFirst({
            where: { id, pressingId },
            include: { commande: { select: { id: true, numero: true, agenceId: true } } },
        });
        if (!r)
            throw new common_1.NotFoundException('Réclamation introuvable');
        if (!u.agenceIds.includes(r.commande.agenceId)) {
            throw new common_1.ForbiddenException("Cette réclamation concerne une agence à laquelle vous n'avez pas accès.");
        }
        return r;
    }
    async fiche(u, id) {
        await this.charger(u, id);
        const r = await this.prisma.reclamation.findUniqueOrThrow({
            where: { id },
            include: {
                agence: { select: { id: true, nom: true } },
                commande: {
                    select: {
                        id: true, numero: true, statut: true, deposeLe: true, retraitPrevuLe: true, remiseLe: true,
                        montantTotal: true, montantPaye: true, solde: true,
                        client: { select: { id: true, nomComplet: true, telephone: true } },
                        vetements: { orderBy: { code: 'asc' }, select: { id: true, code: true, libelle: true, statut: true } },
                    },
                },
                vetement: {
                    select: {
                        id: true, code: true, libelle: true, statut: true, couleur: true, marque: true, defauts: true, observations: true,
                        photos: { orderBy: { creeLe: 'asc' }, select: photos_module_1.CHAMPS_PHOTO },
                    },
                },
                responsable: personne,
                creePar: personne,
                photos: { orderBy: { creeLe: 'asc' }, select: photos_module_1.CHAMPS_PHOTO },
                suivis: { orderBy: { creeLe: 'desc' }, include: { utilisateur: personne } },
            },
        });
        return { ...r, transitions: TRANSITIONS[r.statut] ?? [] };
    }
    async creer(u, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const c = await this.prisma.commande.findFirst({
            where: { id: dto.commandeId, pressingId },
            select: { id: true, numero: true, agenceId: true, vetements: { select: { id: true, code: true } } },
        });
        if (!c)
            throw new common_1.NotFoundException('Commande introuvable');
        (0, utilisateur_connecte_1.verifierAccesAgence)(u, c.agenceId);
        const vetement = dto.vetementId ? c.vetements.find((v) => v.id === dto.vetementId) : undefined;
        if (dto.vetementId && !vetement)
            throw new common_1.BadRequestException("Ce vêtement n'appartient pas à la commande");
        if (dto.responsableId)
            await this.verifierResponsable(pressingId, dto.responsableId);
        await this.refuserSiActive(pressingId, c.id);
        let id;
        try {
            id = await this.prisma.$transaction(async (tx) => {
                const r = await tx.reclamation.create({
                    data: {
                        pressingId, agenceId: c.agenceId, commandeId: c.id, vetementId: vetement?.id ?? null,
                        type: dto.type, description: dto.description.trim(),
                        responsableId: dto.responsableId ?? null, creeParId: u.id,
                    },
                });
                await tx.suiviReclamation.create({
                    data: { pressingId, reclamationId: r.id, utilisateurId: u.id, nouveauStatut: S.OUVERTE, commentaire: 'Réclamation enregistrée' },
                });
                return r.id;
            });
        }
        catch (e) {
            if (estDoublonActif(e))
                await this.refuserSiActive(pressingId, c.id);
            throw e;
        }
        await this.audit.enregistrer({
            pressingId, utilisateurId: u.id, action: 'CREATION', entite: 'Reclamation', entiteId: id,
            details: { commande: c.numero, vetement: vetement?.code, type: dto.type },
        });
        return this.fiche(u, id);
    }
    async refuserSiActive(pressingId, commandeId) {
        const active = await this.prisma.reclamation.findFirst({
            where: { pressingId, commandeId, statut: { in: constantes_1.STATUTS_RECLAMATION_ACTIFS } },
            select: { id: true },
        });
        if (active) {
            throw new common_1.ConflictException({
                message: 'Une réclamation est déjà en cours pour cette commande : complétez-la plutôt que d’en créer une autre.',
                donnees: { reclamationId: active.id },
            });
        }
    }
    async verifierResponsable(pressingId, responsableId) {
        const ok = await this.prisma.utilisateur.count({ where: { id: responsableId, pressingId, actif: true } });
        if (!ok)
            throw new common_1.BadRequestException('Responsable inconnu ou inactif');
    }
    async suivre(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const r = await this.charger(u, id);
        const commentaire = dto.commentaire?.trim() || null;
        const decision = dto.decision?.trim() || null;
        const nouveau = dto.statut && dto.statut !== r.statut ? dto.statut : null;
        const changeResponsable = dto.responsableId !== undefined && dto.responsableId !== r.responsableId;
        if (r.statut === S.CLOTUREE)
            throw new common_1.BadRequestException('Réclamation clôturée : elle ne peut plus être modifiée.');
        if (!nouveau && !commentaire && !decision && !changeResponsable)
            throw new common_1.BadRequestException('Rien à enregistrer');
        if (nouveau && !TRANSITIONS[r.statut].includes(nouveau)) {
            throw new common_1.BadRequestException(`Passage impossible : ${LIBELLE_STATUT[r.statut]} → ${LIBELLE_STATUT[nouveau]}`);
        }
        if (nouveau && [S.RESOLUE, S.REJETEE].includes(nouveau) && !decision) {
            throw new common_1.BadRequestException('Indiquez la décision prise (geste commercial, remboursement, retraitement, refus motivé…).');
        }
        if (nouveau === S.EN_COURS && [S.RESOLUE, S.REJETEE].includes(r.statut) && !commentaire) {
            throw new common_1.BadRequestException('Indiquez pourquoi la réclamation est reprise.');
        }
        if (decision && !nouveau && ![S.OUVERTE, S.EN_COURS].includes(r.statut)) {
            throw new common_1.BadRequestException('La décision ne se modifie plus : reprenez la réclamation pour la changer.');
        }
        if (changeResponsable && dto.responsableId)
            await this.verifierResponsable(pressingId, dto.responsableId);
        const responsableId = changeResponsable
            ? dto.responsableId
            : nouveau === S.EN_COURS && !r.responsableId ? u.id : undefined;
        const maintenant = new Date();
        try {
            await this.prisma.$transaction(async (tx) => {
                const maj = await tx.reclamation.updateMany({
                    where: { id, statut: r.statut },
                    data: {
                        statut: nouveau ?? undefined,
                        decision: decision ?? undefined,
                        responsableId,
                        clotureeLe: nouveau === S.CLOTUREE ? maintenant : nouveau === S.EN_COURS ? null : undefined,
                    },
                });
                if (maj.count !== 1)
                    throw new common_1.ConflictException('La réclamation a été modifiée par quelqu’un d’autre : rechargez la page.');
                const lignes = [
                    commentaire,
                    decision ? `Décision : ${decision}` : null,
                    changeResponsable ? `Responsable : ${await this.nomUtilisateur(tx, dto.responsableId)}` : null,
                ].filter(Boolean);
                await tx.suiviReclamation.create({
                    data: {
                        pressingId, reclamationId: id, utilisateurId: u.id, creeLe: maintenant,
                        ancienStatut: nouveau ? r.statut : null, nouveauStatut: nouveau,
                        commentaire: lignes.join('\n') || null,
                    },
                });
            });
        }
        catch (e) {
            if (estDoublonActif(e))
                await this.refuserSiActive(pressingId, r.commandeId);
            throw e;
        }
        await this.audit.enregistrer({
            pressingId, utilisateurId: u.id, action: nouveau ? `RECLAMATION_${nouveau}` : 'MODIFICATION', entite: 'Reclamation', entiteId: id,
            details: { commande: r.commande.numero, ancienStatut: r.statut, nouveauStatut: nouveau ?? undefined, decision: decision ?? undefined, responsableId },
        });
        return this.fiche(u, id);
    }
    async nomUtilisateur(tx, id) {
        if (!id)
            return 'aucun';
        const p = await tx.utilisateur.findUnique({ where: { id }, select: { matricule: true, nom: true, prenoms: true } });
        return p ? `${[p.prenoms, p.nom].filter(Boolean).join(' ')} (${p.matricule})` : 'inconnu';
    }
    async ajouterPhoto(u, id, fichier, dto) {
        const r = await this.charger(u, id);
        if (r.statut === S.CLOTUREE)
            throw new common_1.BadRequestException('Réclamation clôturée : impossible d’ajouter une photo.');
        const photo = await this.photos.enregistrer(u, fichier, { reclamationId: id }, constantes_1.TYPE_PHOTO.RECLAMATION, dto.legende);
        await this.audit.enregistrer({
            pressingId: r.pressingId, utilisateurId: u.id, action: 'PHOTO', entite: 'Reclamation', entiteId: id, details: { photoId: photo.id },
        });
        return photo;
    }
};
exports.ReclamationsService = ReclamationsService;
exports.ReclamationsService = ReclamationsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        photos_module_1.PhotosService])
], ReclamationsService);
let ReclamationsController = class ReclamationsController {
    constructor(service) {
        this.service = service;
    }
    lister(f, u) {
        return this.service.lister(u, f);
    }
    responsables(u) {
        return this.service.responsables(u);
    }
    fiche(id, u) {
        return this.service.fiche(u, id);
    }
    async creer(dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.creer(u, dto), 'Réclamation enregistrée');
    }
    async suivre(id, dto, u) {
        const r = await this.service.suivre(u, id, dto);
        const message = dto.statut === S.CLOTUREE ? 'Réclamation clôturée' : dto.statut ? `Réclamation : ${LIBELLE_STATUT[r.statut]}` : 'Suivi enregistré';
        return (0, reponse_1.avecMessage)(r, message);
    }
    async ajouterPhoto(id, fichier, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.ajouterPhoto(u, id, fichier, dto), 'Photo ajoutée');
    }
};
exports.ReclamationsController = ReclamationsController;
__decorate([
    (0, common_1.Get)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.RECLAMATIONS_VOIR.code),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [RechercheReclamationsDto, Object]),
    __metadata("design:returntype", void 0)
], ReclamationsController.prototype, "lister", null);
__decorate([
    (0, common_1.Get)('responsables'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.RECLAMATIONS_VOIR.code),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ReclamationsController.prototype, "responsables", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.RECLAMATIONS_VOIR.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], ReclamationsController.prototype, "fiche", null);
__decorate([
    (0, common_1.Post)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.RECLAMATIONS_GERER.code),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreerReclamationDto, Object]),
    __metadata("design:returntype", Promise)
], ReclamationsController.prototype, "creer", null);
__decorate([
    (0, common_1.Post)(':id/suivis'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.RECLAMATIONS_GERER.code),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, SuiviReclamationDto, Object]),
    __metadata("design:returntype", Promise)
], ReclamationsController.prototype, "suivre", null);
__decorate([
    (0, common_1.Post)(':id/photos'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.RECLAMATIONS_GERER.code),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    (0, common_1.UseInterceptors)((0, photos_module_1.recevoirPhoto)()),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object, photos_module_1.AjouterPhotoDto, Object]),
    __metadata("design:returntype", Promise)
], ReclamationsController.prototype, "ajouterPhoto", null);
exports.ReclamationsController = ReclamationsController = __decorate([
    (0, common_1.Controller)('reclamations'),
    __metadata("design:paramtypes", [ReclamationsService])
], ReclamationsController);
let ReclamationsModule = class ReclamationsModule {
};
exports.ReclamationsModule = ReclamationsModule;
exports.ReclamationsModule = ReclamationsModule = __decorate([
    (0, common_1.Module)({
        controllers: [ReclamationsController],
        providers: [ReclamationsService],
    })
], ReclamationsModule);
//# sourceMappingURL=reclamations.module.js.map