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
exports.ClientsModule = exports.ClientsController = exports.ClientsService = exports.ModifierClientDto = exports.CreerClientDto = void 0;
const common_1 = require("@nestjs/common");
const mapped_types_1 = require("@nestjs/mapped-types");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const reponse_1 = require("../common/reponse");
const telephone_1 = require("../common/telephone");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
class CreerClientDto {
}
exports.CreerClientDto = CreerClientDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le nom du client est obligatoire' }),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", String)
], CreerClientDto.prototype, "nomComplet", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le téléphone est obligatoire' }),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], CreerClientDto.prototype, "telephone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)({}, { message: 'Adresse e-mail invalide' }),
    (0, class_validator_1.MaxLength)(180),
    __metadata("design:type", String)
], CreerClientDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], CreerClientDto.prototype, "adresse", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], CreerClientDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreerClientDto.prototype, "ignorerDoublon", void 0);
class ModifierClientDto extends (0, mapped_types_1.PartialType)(CreerClientDto) {
}
exports.ModifierClientDto = ModifierClientDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ModifierClientDto.prototype, "archive", void 0);
const CHAMPS_LISTE = { id: true, nomComplet: true, telephone: true, email: true, adresse: true, notes: true, archive: true, creeLe: true };
let ClientsService = class ClientsService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async rechercher(u, recherche = '', archives = false) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const texte = recherche.trim();
        const chiffres = (0, telephone_1.normaliserTelephone)(texte);
        const where = { pressingId, ...(archives ? {} : { archive: false }) };
        if (texte) {
            where.OR = chiffres.length >= 3 && /^[\d\s+().-]+$/.test(texte)
                ? [{ telephone: { contains: chiffres } }]
                : [{ nomComplet: { contains: texte } }, ...(chiffres.length >= 3 ? [{ telephone: { contains: chiffres } }] : [])];
        }
        const clients = await this.prisma.client.findMany({
            where,
            orderBy: texte ? [{ nomComplet: 'asc' }] : [{ creeLe: 'desc' }],
            take: 50,
            select: CHAMPS_LISTE,
        });
        const totaux = await this.prisma.commande.groupBy({
            by: ['clientId'],
            where: { pressingId, clientId: { in: clients.map((c) => c.id) }, statut: { not: constantes_1.STATUT_COMMANDE.CANCELLED } },
            _count: true,
            _sum: { solde: true },
        });
        const parClient = new Map(totaux.map((t) => [t.clientId, t]));
        return clients.map((c) => ({
            ...c,
            nbCommandes: parClient.get(c.id)?._count ?? 0,
            soldeDu: Number(parClient.get(c.id)?._sum.solde ?? 0),
        }));
    }
    async fiche(u, id) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const client = await this.prisma.client.findFirst({ where: { id, pressingId }, select: CHAMPS_LISTE });
        if (!client)
            throw new common_1.NotFoundException('Client introuvable');
        const [commandes, reclamations] = await Promise.all([
            this.prisma.commande.findMany({
                where: { pressingId, clientId: id },
                orderBy: { deposeLe: 'desc' },
                take: 100,
                select: {
                    id: true, numero: true, deposeLe: true, retraitPrevuLe: true, statut: true, priorite: true,
                    montantTotal: true, montantPaye: true, solde: true,
                    agence: { select: { nom: true } },
                    _count: { select: { vetements: true } },
                },
            }),
            this.prisma.reclamation.findMany({
                where: { pressingId, commande: { clientId: id, agenceId: { in: u.agenceIds } } },
                orderBy: { creeLe: 'desc' },
                take: 50,
                select: { id: true, type: true, statut: true, creeLe: true, description: true, commande: { select: { id: true, numero: true } } },
            }),
        ]);
        const actives = commandes.filter((c) => c.statut !== constantes_1.STATUT_COMMANDE.CANCELLED);
        return {
            ...client,
            commandes,
            nbReclamations: reclamations.length,
            reclamations: u.permissions.includes(permissions_1.PERMISSIONS.RECLAMATIONS_VOIR.code) ? reclamations : [],
            soldeDu: actives.reduce((s, c) => s + Number(c.solde), 0),
            totalDepense: actives.reduce((s, c) => s + Number(c.montantPaye), 0),
        };
    }
    async creer(u, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const { ignorerDoublon, ...donnees } = dto;
        const telephone = this.telephoneValide(dto.telephone);
        if (!ignorerDoublon) {
            const existant = await this.prisma.client.findFirst({ where: { pressingId, telephone }, select: CHAMPS_LISTE });
            if (existant) {
                throw new common_1.ConflictException({
                    message: `Un client existe déjà avec ce numéro : ${existant.nomComplet}.`,
                    donnees: { doublon: existant },
                });
            }
        }
        const client = await this.prisma.client.create({
            data: { ...donnees, nomComplet: dto.nomComplet.trim(), telephone, email: dto.email?.trim() || null, pressingId },
            select: CHAMPS_LISTE,
        });
        await this.audit.enregistrer({ pressingId, utilisateurId: u.id, action: 'CREATION', entite: 'Client', entiteId: client.id });
        return client;
    }
    async modifier(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const existant = await this.prisma.client.findFirst({ where: { id, pressingId } });
        if (!existant)
            throw new common_1.NotFoundException('Client introuvable');
        const { ignorerDoublon, ...donnees } = dto;
        const telephone = dto.telephone !== undefined ? this.telephoneValide(dto.telephone) : undefined;
        if (telephone && telephone !== existant.telephone && !ignorerDoublon) {
            const autre = await this.prisma.client.findFirst({ where: { pressingId, telephone, id: { not: id } }, select: CHAMPS_LISTE });
            if (autre) {
                throw new common_1.ConflictException({ message: `Ce numéro est déjà celui de ${autre.nomComplet}.`, donnees: { doublon: autre } });
            }
        }
        const client = await this.prisma.client.update({
            where: { id },
            data: { ...donnees, nomComplet: dto.nomComplet?.trim(), telephone, email: dto.email === undefined ? undefined : dto.email.trim() || null },
            select: CHAMPS_LISTE,
        });
        await this.audit.enregistrer({
            pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'Client', entiteId: id, details: { champs: Object.keys(donnees) },
        });
        return client;
    }
    telephoneValide(saisie) {
        const telephone = (0, telephone_1.normaliserTelephone)(saisie);
        if (telephone.length < 8 || telephone.length > 15) {
            throw new common_1.BadRequestException('Numéro de téléphone invalide (8 à 15 chiffres)');
        }
        return telephone;
    }
};
exports.ClientsService = ClientsService;
exports.ClientsService = ClientsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], ClientsService);
let ClientsController = class ClientsController {
    constructor(service) {
        this.service = service;
    }
    rechercher(u, recherche, archives) {
        return this.service.rechercher(u, recherche, archives === '1');
    }
    fiche(id, u) {
        return this.service.fiche(u, id);
    }
    async creer(dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.creer(u, dto), 'Client enregistré');
    }
    async modifier(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifier(u, id, dto), 'Fiche client modifiée');
    }
};
exports.ClientsController = ClientsController;
__decorate([
    (0, common_1.Get)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CLIENTS_VOIR.code),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __param(1, (0, common_1.Query)('recherche')),
    __param(2, (0, common_1.Query)('archives')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], ClientsController.prototype, "rechercher", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CLIENTS_VOIR.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], ClientsController.prototype, "fiche", null);
__decorate([
    (0, common_1.Post)(),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CLIENTS_GERER.code),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreerClientDto, Object]),
    __metadata("design:returntype", Promise)
], ClientsController.prototype, "creer", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CLIENTS_GERER.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ModifierClientDto, Object]),
    __metadata("design:returntype", Promise)
], ClientsController.prototype, "modifier", null);
exports.ClientsController = ClientsController = __decorate([
    (0, common_1.Controller)('clients'),
    __metadata("design:paramtypes", [ClientsService])
], ClientsController);
let ClientsModule = class ClientsModule {
};
exports.ClientsModule = ClientsModule;
exports.ClientsModule = ClientsModule = __decorate([
    (0, common_1.Module)({ controllers: [ClientsController], providers: [ClientsService] })
], ClientsModule);
//# sourceMappingURL=clients.module.js.map