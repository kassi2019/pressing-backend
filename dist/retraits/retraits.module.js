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
exports.RetraitsModule = exports.RetraitsController = exports.RetraitsService = exports.ConfirmerRetraitDto = void 0;
const common_1 = require("@nestjs/common");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const caisse_1 = require("../common/caisse");
const idempotence_1 = require("../common/idempotence");
const production_1 = require("../common/production");
const reponse_1 = require("../common/reponse");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
const commandes_module_1 = require("../commandes/commandes.module");
const commandes_service_1 = require("../commandes/commandes.service");
const caisse_dto_1 = require("../caisse/caisse.dto");
class ConfirmerRetraitDto {
}
exports.ConfirmerRetraitDto = ConfirmerRetraitDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Choisissez au moins un vêtement à remettre' }),
    (0, class_validator_1.ArrayMaxSize)(500),
    (0, class_validator_1.IsInt)({ each: true }),
    (0, class_validator_1.IsPositive)({ each: true }),
    __metadata("design:type", Array)
], ConfirmerRetraitDto.prototype, "vetementIds", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", String)
], ConfirmerRetraitDto.prototype, "retireePar", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => caisse_dto_1.EncaisserDto),
    __metadata("design:type", caisse_dto_1.EncaisserDto)
], ConfirmerRetraitDto.prototype, "paiement", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], ConfirmerRetraitDto.prototype, "motifCredit", void 0);
let RetraitsService = class RetraitsService {
    constructor(prisma, audit, commandes) {
        this.prisma = prisma;
        this.audit = audit;
        this.commandes = commandes;
    }
    async confirmer(u, commandeId, dto, cle) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const c = await this.prisma.commande.findFirst({
            where: { id: commandeId, pressingId },
            include: {
                client: { select: { nomComplet: true } },
                pressing: { select: { retraitPartielAutorise: true, modeCircuit: true } },
                vetements: { select: { id: true, code: true, statut: true } },
            },
        });
        if (!c)
            throw new common_1.NotFoundException('Commande introuvable');
        (0, utilisateur_connecte_1.verifierAccesAgence)(u, c.agenceId);
        if (c.statut === constantes_1.STATUT_COMMANDE.CANCELLED)
            throw new common_1.BadRequestException('Commande annulée : aucun retrait possible');
        const ids = [...new Set(dto.vetementIds)];
        const choisis = c.vetements.filter((v) => ids.includes(v.id));
        if (choisis.length !== ids.length)
            throw new common_1.BadRequestException('Un vêtement choisi n’appartient pas à cette commande');
        const dejaRemis = choisis.filter((v) => v.statut === constantes_1.STATUT_VETEMENT.DELIVERED);
        if (dejaRemis.length)
            throw new common_1.BadRequestException(`Déjà remis : ${dejaRemis.map((v) => v.code).join(', ')}`);
        const circuitSimple = c.pressing.modeCircuit === constantes_1.MODE_CIRCUIT.SIMPLE;
        const statutsRemettables = circuitSimple
            ? Object.values(constantes_1.STATUT_VETEMENT).filter((s) => s !== constantes_1.STATUT_VETEMENT.DELIVERED && s !== constantes_1.STATUT_VETEMENT.CANCELLED)
            : [constantes_1.STATUT_VETEMENT.READY];
        const pasPrets = choisis.filter((v) => !statutsRemettables.includes(v.statut));
        if (pasPrets.length) {
            throw new common_1.BadRequestException(`Seuls les vêtements prêts peuvent être remis. Pas encore prêts : ${pasPrets.map((v) => v.code).join(', ')}`);
        }
        const restants = c.vetements.filter((v) => !ids.includes(v.id) && v.statut !== constantes_1.STATUT_VETEMENT.DELIVERED && v.statut !== constantes_1.STATUT_VETEMENT.CANCELLED);
        if (restants.length && !c.pressing.retraitPartielAutorise) {
            throw new common_1.BadRequestException('Le retrait partiel est désactivé pour ce pressing : tous les vêtements doivent être remis ensemble.');
        }
        const paiement = dto.paiement && dto.paiement.montant > 0 ? dto.paiement : null;
        if (paiement && !u.permissions.includes(permissions_1.PERMISSIONS.CAISSE_ENCAISSER.code)) {
            throw new common_1.ForbiddenException("Vous n'avez pas le droit d'encaisser : faites régler le solde en caisse avant le retrait.");
        }
        const soldeApres = (0, caisse_1.arrondir)(Number(c.solde) - (paiement?.montant ?? 0));
        const motifCredit = dto.motifCredit?.trim() || null;
        if (soldeApres > 0) {
            if (!u.permissions.includes(permissions_1.PERMISSIONS.RETRAITS_CREDIT.code)) {
                throw new common_1.ForbiddenException({
                    message: `Il reste ${(0, caisse_1.formatMontant)(soldeApres)} à payer. Encaissez le solde, ou demandez à un responsable d'autoriser la remise.`,
                    donnees: { solde: soldeApres },
                });
            }
            if (!motifCredit) {
                throw new common_1.BadRequestException({
                    message: `Il reste ${(0, caisse_1.formatMontant)(soldeApres)} à payer : indiquez le motif de l'autorisation exceptionnelle.`,
                    donnees: { solde: soldeApres },
                });
            }
        }
        const retireePar = dto.retireePar?.trim() || null;
        const maintenant = new Date();
        const { id: retraitId, deja } = await (0, idempotence_1.executerUneFois)(this.prisma, pressingId, cle, `POST /commandes/${commandeId}/retrait`, async (tx) => {
            let paiementId = null;
            if (paiement) {
                const p = await (0, caisse_1.enregistrerMouvement)(tx, {
                    pressingId, commandeId, utilisateurId: u.id, type: constantes_1.TYPE_PAIEMENT.PAIEMENT,
                    montant: paiement.montant, moyen: paiement.moyen, reference: paiement.reference, montantRecu: paiement.montantRecu,
                });
                paiementId = p.id;
            }
            const { solde } = await tx.commande.findUniqueOrThrow({ where: { id: commandeId }, select: { solde: true } });
            const soldeRestant = Number(solde);
            if (soldeRestant > 0 && !motifCredit) {
                throw new common_1.ConflictException('Le solde a changé pendant la saisie : rechargez la commande.');
            }
            const retrait = await tx.retrait.create({
                data: {
                    pressingId, commandeId, agenceId: c.agenceId, remisParId: u.id, retireePar, remisLe: maintenant,
                    paiementId, soldeRestant, motifCredit: soldeRestant > 0 ? motifCredit : null, mode: 'COMPTOIR',
                },
            });
            const maj = await tx.vetement.updateMany({
                where: { id: { in: ids }, pressingId, commandeId, statut: { in: statutsRemettables } },
                data: { statut: constantes_1.STATUT_VETEMENT.DELIVERED, statutDepuis: maintenant, remisLe: maintenant, remisParId: u.id, retraitId: retrait.id },
            });
            if (maj.count !== ids.length) {
                throw new common_1.ConflictException('Un vêtement a changé de statut pendant la saisie : rechargez la commande.');
            }
            await tx.evenementProduction.createMany({
                data: choisis.map((v) => ({
                    pressingId, vetementId: v.id, utilisateurId: u.id, agenceId: c.agenceId,
                    ancienStatut: v.statut, nouveauStatut: constantes_1.STATUT_VETEMENT.DELIVERED, source: 'RETRAIT',
                    commentaire: `Remis à ${retireePar ?? c.client.nomComplet}${soldeRestant > 0 ? ` · crédit autorisé : ${motifCredit}` : ''}`,
                    survenuLe: maintenant,
                })),
            });
            await tx.commande.update({ where: { id: commandeId }, data: { retireePar: retireePar ?? undefined, remiseLe: maintenant } });
            await (0, production_1.recalculerStatutCommande)(tx, commandeId);
            return retrait.id;
        });
        if (!deja) {
            await this.audit.enregistrer({
                pressingId, utilisateurId: u.id, action: 'RETRAIT', entite: 'Commande', entiteId: commandeId,
                details: {
                    numero: c.numero, retraitId, vetements: choisis.map((v) => v.code), retireePar,
                    paiement: paiement ? { montant: paiement.montant, moyen: paiement.moyen } : undefined,
                    creditAutorise: soldeApres > 0 ? { solde: soldeApres, motif: motifCredit } : undefined,
                    partiel: restants.length > 0 || undefined,
                },
            });
        }
        return { retraitId, deja, commande: await this.commandes.detail(u, commandeId) };
    }
};
exports.RetraitsService = RetraitsService;
exports.RetraitsService = RetraitsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        commandes_service_1.CommandesService])
], RetraitsService);
let RetraitsController = class RetraitsController {
    constructor(service) {
        this.service = service;
    }
    async confirmer(id, dto, u, cle) {
        const r = await this.service.confirmer(u, id, dto, cle);
        const nb = r.commande.retraits.find((x) => x.id === r.retraitId)?.vetements.length ?? dto.vetementIds.length;
        return (0, reponse_1.avecMessage)(r, r.deja ? 'Retrait déjà enregistré' : `${nb} vêtement(s) remis au client`);
    }
};
exports.RetraitsController = RetraitsController;
__decorate([
    (0, common_1.Post)(':id/retrait'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.RETRAITS_CONFIRMER.code),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __param(3, (0, common_1.Headers)('idempotency-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, ConfirmerRetraitDto, Object, String]),
    __metadata("design:returntype", Promise)
], RetraitsController.prototype, "confirmer", null);
exports.RetraitsController = RetraitsController = __decorate([
    (0, common_1.Controller)('commandes'),
    __metadata("design:paramtypes", [RetraitsService])
], RetraitsController);
let RetraitsModule = class RetraitsModule {
};
exports.RetraitsModule = RetraitsModule;
exports.RetraitsModule = RetraitsModule = __decorate([
    (0, common_1.Module)({
        imports: [commandes_module_1.CommandesModule],
        controllers: [RetraitsController],
        providers: [RetraitsService],
    })
], RetraitsModule);
//# sourceMappingURL=retraits.module.js.map