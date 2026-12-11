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
exports.CatalogueModule = exports.CatalogueController = exports.CatalogueService = exports.ModifierSupplementDto = exports.CreerSupplementDto = exports.FixerTarifDto = exports.ModifierPrestationDto = exports.CreerPrestationDto = exports.ModifierTypeDto = exports.CreerTypeDto = void 0;
const common_1 = require("@nestjs/common");
const mapped_types_1 = require("@nestjs/mapped-types");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const reponse_1 = require("../common/reponse");
const entier_optionnel_pipe_1 = require("../common/entier-optionnel.pipe");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
const CATEGORIES = ['VETEMENT', 'LINGE_MAISON', 'AMEUBLEMENT', 'AUTRE'];
class CreerTypeDto {
}
exports.CreerTypeDto = CreerTypeDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le nom est obligatoire' }),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreerTypeDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(CATEGORIES),
    __metadata("design:type", String)
], CreerTypeDto.prototype, "categorie", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreerTypeDto.prototype, "ordre", void 0);
class ModifierTypeDto extends (0, mapped_types_1.PartialType)(CreerTypeDto) {
}
exports.ModifierTypeDto = ModifierTypeDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ModifierTypeDto.prototype, "actif", void 0);
class CreerPrestationDto {
}
exports.CreerPrestationDto = CreerPrestationDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le nom est obligatoire' }),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreerPrestationDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], CreerPrestationDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(24 * 30),
    __metadata("design:type", Number)
], CreerPrestationDto.prototype, "dureeDefautHeures", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(constantes_1.STATUTS_EN_PRODUCTION, { each: true, message: 'Étape de production inconnue' }),
    __metadata("design:type", Array)
], CreerPrestationDto.prototype, "etapes", void 0);
class ModifierPrestationDto extends (0, mapped_types_1.PartialType)(CreerPrestationDto) {
}
exports.ModifierPrestationDto = ModifierPrestationDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ModifierPrestationDto.prototype, "actif", void 0);
class FixerTarifDto {
}
exports.FixerTarifDto = FixerTarifDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], FixerTarifDto.prototype, "typeVetementId", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], FixerTarifDto.prototype, "prestationId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], FixerTarifDto.prototype, "variante", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((_o, v) => v !== null),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { message: 'Prix invalide' }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(10_000_000),
    __metadata("design:type", Number)
], FixerTarifDto.prototype, "prix", void 0);
class CreerSupplementDto {
}
exports.CreerSupplementDto = CreerSupplementDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le nom est obligatoire' }),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreerSupplementDto.prototype, "nom", void 0);
__decorate([
    (0, class_validator_1.IsIn)(['MONTANT', 'POURCENTAGE']),
    __metadata("design:type", String)
], CreerSupplementDto.prototype, "type", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.IsPositive)({ message: 'La valeur doit être positive' }),
    __metadata("design:type", Number)
], CreerSupplementDto.prototype, "valeur", void 0);
class ModifierSupplementDto extends (0, mapped_types_1.PartialType)(CreerSupplementDto) {
}
exports.ModifierSupplementDto = ModifierSupplementDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ModifierSupplementDto.prototype, "actif", void 0);
let CatalogueService = class CatalogueService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async lire(u, tous) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const actif = tous ? undefined : true;
        const [pressing, types, prestations, tarifs, supplements] = await Promise.all([
            this.prisma.pressing.findUniqueOrThrow({ where: { id: pressingId }, select: { delaiNormalHeures: true, delaiExpressHeures: true, devise: true } }),
            this.prisma.typeVetement.findMany({ where: { pressingId, actif }, orderBy: [{ ordre: 'asc' }, { nom: 'asc' }] }),
            this.prisma.prestation.findMany({ where: { pressingId, actif }, orderBy: { nom: 'asc' } }),
            this.prisma.tarif.findMany({
                where: { pressingId, valideJusquAu: null },
                orderBy: [{ typeVetementId: 'asc' }, { prestationId: 'asc' }, { variante: 'asc' }],
            }),
            this.prisma.supplement.findMany({ where: { pressingId, actif }, orderBy: { nom: 'asc' } }),
        ]);
        return {
            delais: { normalHeures: pressing.delaiNormalHeures, expressHeures: pressing.delaiExpressHeures },
            devise: pressing.devise,
            types,
            prestations: prestations.map((p) => ({ ...p, etapes: p.circuit ? p.circuit.split(',') : [] })),
            tarifs,
            supplements,
        };
    }
    async creerType(u, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const type = await this.prisma.typeVetement.create({ data: { ...dto, nom: dto.nom.trim(), pressingId } });
        await this.journal(u, 'CREATION', 'TypeVetement', type.id, dto);
        return type;
    }
    async modifierType(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        await this.existe(this.prisma.typeVetement.findFirst({ where: { id, pressingId } }), 'Type de vêtement');
        const type = await this.prisma.typeVetement.update({ where: { id }, data: { ...dto, nom: dto.nom?.trim() } });
        await this.journal(u, 'MODIFICATION', 'TypeVetement', id, dto);
        return type;
    }
    async creerPrestation(u, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const { etapes, ...reste } = dto;
        const prestation = await this.prisma.prestation.create({
            data: { ...reste, nom: dto.nom.trim(), circuit: this.circuit(etapes), pressingId },
        });
        await this.journal(u, 'CREATION', 'Prestation', prestation.id, dto);
        return prestation;
    }
    async modifierPrestation(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        await this.existe(this.prisma.prestation.findFirst({ where: { id, pressingId } }), 'Prestation');
        const { etapes, ...reste } = dto;
        const prestation = await this.prisma.prestation.update({
            where: { id },
            data: { ...reste, nom: dto.nom?.trim(), ...(etapes !== undefined ? { circuit: this.circuit(etapes) } : {}) },
        });
        await this.journal(u, 'MODIFICATION', 'Prestation', id, dto);
        return prestation;
    }
    circuit(etapes) {
        if (!etapes || etapes.length === 0)
            return null;
        return constantes_1.STATUTS_EN_PRODUCTION.filter((e) => etapes.includes(e)).join(',');
    }
    async fixerTarif(u, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const [type, prestation] = await Promise.all([
            this.prisma.typeVetement.findFirst({ where: { id: dto.typeVetementId, pressingId } }),
            this.prisma.prestation.findFirst({ where: { id: dto.prestationId, pressingId } }),
        ]);
        if (!type || !prestation)
            throw new common_1.NotFoundException('Type de vêtement ou prestation introuvable');
        const variante = dto.variante?.trim() || null;
        const resultat = await this.prisma.$transaction(async (tx) => {
            const enCours = await tx.tarif.findFirst({
                where: { pressingId, typeVetementId: type.id, prestationId: prestation.id, variante, valideJusquAu: null },
            });
            if (enCours && dto.prix !== null && Number(enCours.prix) === dto.prix)
                return enCours;
            const maintenant = new Date();
            if (enCours)
                await tx.tarif.update({ where: { id: enCours.id }, data: { valideJusquAu: maintenant } });
            if (dto.prix === null)
                return null;
            return tx.tarif.create({
                data: { pressingId, typeVetementId: type.id, prestationId: prestation.id, variante, prix: dto.prix, valideDu: maintenant },
            });
        });
        await this.journal(u, dto.prix === null ? 'SUPPRESSION' : 'MODIFICATION', 'Tarif', resultat?.id ?? null, {
            type: type.nom, prestation: prestation.nom, variante, prix: dto.prix,
        });
        return resultat;
    }
    async historiqueTarifs(u, typeVetementId, prestationId) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        return this.prisma.tarif.findMany({
            where: { pressingId, typeVetementId, prestationId },
            orderBy: [{ valideDu: 'desc' }, { id: 'desc' }],
            take: 200,
            include: { typeVetement: { select: { nom: true } }, prestation: { select: { nom: true } } },
        });
    }
    async creerSupplement(u, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        this.verifierPourcentage(dto.type, dto.valeur);
        const supplement = await this.prisma.supplement.create({ data: { ...dto, nom: dto.nom.trim(), pressingId } });
        await this.journal(u, 'CREATION', 'Supplement', supplement.id, dto);
        return supplement;
    }
    async modifierSupplement(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const existant = await this.existe(this.prisma.supplement.findFirst({ where: { id, pressingId } }), 'Supplément');
        this.verifierPourcentage(dto.type ?? existant.type, dto.valeur ?? Number(existant.valeur));
        const supplement = await this.prisma.supplement.update({ where: { id }, data: { ...dto, nom: dto.nom?.trim() } });
        await this.journal(u, 'MODIFICATION', 'Supplement', id, dto);
        return supplement;
    }
    verifierPourcentage(type, valeur) {
        if (type === 'POURCENTAGE' && valeur > 100)
            throw new common_1.BadRequestException('Un pourcentage ne peut pas dépasser 100 %');
    }
    async existe(recherche, libelle) {
        const objet = await recherche;
        if (!objet)
            throw new common_1.NotFoundException(`${libelle} introuvable`);
        return objet;
    }
    journal(u, action, entite, entiteId, details) {
        return this.audit.enregistrer({ pressingId: u.pressingId, utilisateurId: u.id, action, entite, entiteId, details });
    }
};
exports.CatalogueService = CatalogueService;
exports.CatalogueService = CatalogueService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], CatalogueService);
let CatalogueController = class CatalogueController {
    constructor(service) {
        this.service = service;
    }
    lire(u, tous) {
        return this.service.lire(u, tous === '1' || tous === 'true');
    }
    async creerType(dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.creerType(u, dto), 'Type de vêtement ajouté');
    }
    async modifierType(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifierType(u, id, dto), 'Type de vêtement modifié');
    }
    async creerPrestation(dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.creerPrestation(u, dto), 'Prestation ajoutée');
    }
    async modifierPrestation(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifierPrestation(u, id, dto), 'Prestation modifiée');
    }
    async fixerTarif(dto, u) {
        const tarif = await this.service.fixerTarif(u, dto);
        return (0, reponse_1.avecMessage)(tarif, dto.prix === null ? 'Tarif retiré' : 'Tarif enregistré');
    }
    historique(u, typeVetementId, prestationId) {
        return this.service.historiqueTarifs(u, typeVetementId, prestationId);
    }
    async creerSupplement(dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.creerSupplement(u, dto), 'Supplément ajouté');
    }
    async modifierSupplement(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifierSupplement(u, id, dto), 'Supplément modifié');
    }
};
exports.CatalogueController = CatalogueController;
__decorate([
    (0, common_1.Get)(),
    (0, decorateurs_1.Permissions)(),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.CATALOGUE_VOIR.code, permissions_1.PERMISSIONS.COMMANDES_CREER.code),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __param(1, (0, common_1.Query)('tous')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "lire", null);
__decorate([
    (0, common_1.Post)('types'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreerTypeDto, Object]),
    __metadata("design:returntype", Promise)
], CatalogueController.prototype, "creerType", null);
__decorate([
    (0, common_1.Patch)('types/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ModifierTypeDto, Object]),
    __metadata("design:returntype", Promise)
], CatalogueController.prototype, "modifierType", null);
__decorate([
    (0, common_1.Post)('prestations'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreerPrestationDto, Object]),
    __metadata("design:returntype", Promise)
], CatalogueController.prototype, "creerPrestation", null);
__decorate([
    (0, common_1.Patch)('prestations/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ModifierPrestationDto, Object]),
    __metadata("design:returntype", Promise)
], CatalogueController.prototype, "modifierPrestation", null);
__decorate([
    (0, common_1.Put)('tarifs'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [FixerTarifDto, Object]),
    __metadata("design:returntype", Promise)
], CatalogueController.prototype, "fixerTarif", null);
__decorate([
    (0, common_1.Get)('tarifs/historique'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CATALOGUE_VOIR.code),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __param(1, (0, common_1.Query)('typeVetementId', entier_optionnel_pipe_1.EntierOptionnelPipe)),
    __param(2, (0, common_1.Query)('prestationId', entier_optionnel_pipe_1.EntierOptionnelPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Number]),
    __metadata("design:returntype", void 0)
], CatalogueController.prototype, "historique", null);
__decorate([
    (0, common_1.Post)('supplements'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreerSupplementDto, Object]),
    __metadata("design:returntype", Promise)
], CatalogueController.prototype, "creerSupplement", null);
__decorate([
    (0, common_1.Patch)('supplements/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ModifierSupplementDto, Object]),
    __metadata("design:returntype", Promise)
], CatalogueController.prototype, "modifierSupplement", null);
exports.CatalogueController = CatalogueController = __decorate([
    (0, common_1.Controller)('catalogue'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CATALOGUE_GERER.code),
    __metadata("design:paramtypes", [CatalogueService])
], CatalogueController);
let CatalogueModule = class CatalogueModule {
};
exports.CatalogueModule = CatalogueModule;
exports.CatalogueModule = CatalogueModule = __decorate([
    (0, common_1.Module)({ controllers: [CatalogueController], providers: [CatalogueService] })
], CatalogueModule);
//# sourceMappingURL=catalogue.module.js.map