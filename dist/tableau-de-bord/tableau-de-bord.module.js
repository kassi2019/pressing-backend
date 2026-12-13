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
exports.TableauDeBordModule = exports.TableauDeBordController = void 0;
const common_1 = require("@nestjs/common");
const entier_optionnel_pipe_1 = require("../common/entier-optionnel.pipe");
const prisma_service_1 = require("../prisma/prisma.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
const STATUTS_COMMANDE_OUVERTE = [constantes_1.STATUT_COMMANDE.RECEIVED, constantes_1.STATUT_COMMANDE.IN_PROGRESS, constantes_1.STATUT_COMMANDE.READY, constantes_1.STATUT_COMMANDE.PARTIALLY_DELIVERED];
let TableauDeBordController = class TableauDeBordController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async indicateurs(u, agenceId) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        if (agenceId)
            (0, utilisateur_connecte_1.verifierAccesAgence)(u, agenceId);
        const agences = agenceId ? [agenceId] : u.agenceIds;
        const debutJour = new Date();
        debutJour.setUTCHours(0, 0, 0, 0);
        const maintenant = new Date();
        const filtreCommande = { pressingId, agenceId: { in: agences } };
        const [commandesDuJour, vetementsEnProduction, commandesPretes, commandesEnRetard, commandesEnAttente, paiementsDuJour, urgentes, bloques] = await Promise.all([
            this.prisma.commande.count({ where: { ...filtreCommande, deposeLe: { gte: debutJour }, statut: { not: constantes_1.STATUT_COMMANDE.CANCELLED } } }),
            this.prisma.vetement.count({ where: { pressingId, statut: { in: constantes_1.STATUTS_EN_PRODUCTION }, commande: { agenceId: { in: agences } } } }),
            this.prisma.commande.count({ where: { ...filtreCommande, statut: constantes_1.STATUT_COMMANDE.READY } }),
            this.prisma.commande.count({
                where: { ...filtreCommande, retraitPrevuLe: { lt: maintenant }, statut: { in: [constantes_1.STATUT_COMMANDE.RECEIVED, constantes_1.STATUT_COMMANDE.IN_PROGRESS] } },
            }),
            this.prisma.commande.count({ where: { ...filtreCommande, statut: { in: STATUTS_COMMANDE_OUVERTE } } }),
            this.prisma.paiement.groupBy({
                by: ['moyen', 'type'],
                where: { pressingId, statut: 'CONFIRME', payeLe: { gte: debutJour }, commande: { agenceId: { in: agences } } },
                _sum: { montant: true },
                _count: true,
            }),
            this.prisma.commande.findMany({
                where: {
                    ...filtreCommande,
                    statut: { in: STATUTS_COMMANDE_OUVERTE },
                    OR: [{ priorite: constantes_1.PRIORITE.EXPRESS }, { retraitPrevuLe: { lt: maintenant } }],
                },
                orderBy: { retraitPrevuLe: 'asc' },
                take: 10,
                select: {
                    id: true, numero: true, priorite: true, statut: true, retraitPrevuLe: true, solde: true,
                    client: { select: { nomComplet: true } },
                    agence: { select: { nom: true } },
                },
            }),
            this.prisma.vetement.findMany({
                where: { pressingId, statut: constantes_1.STATUT_VETEMENT.ON_HOLD, commande: { agenceId: { in: agences } } },
                orderBy: { modifieLe: 'asc' },
                take: 10,
                select: { id: true, code: true, libelle: true, motifBlocage: true, modifieLe: true, commande: { select: { id: true, numero: true } } },
            }),
        ]);
        const encaissements = {};
        let totalEncaisse = 0;
        for (const ligne of paiementsDuJour) {
            const montant = Number(ligne._sum.montant ?? 0) * (ligne.type === constantes_1.TYPE_PAIEMENT.REMBOURSEMENT ? -1 : 1);
            encaissements[ligne.moyen] = (encaissements[ligne.moyen] ?? 0) + montant;
            totalEncaisse += montant;
        }
        return {
            cartes: { commandesDuJour, vetementsEnProduction, commandesPretes, commandesEnRetard, commandesEnAttente, totalEncaisse },
            encaissementsParMoyen: encaissements,
            ventes7Jours: await this.ventes7Jours(pressingId, agences),
            commandesUrgentes: urgentes,
            vetementsBloques: bloques,
        };
    }
    async ventes7Jours(pressingId, agences) {
        const debut = new Date();
        debut.setUTCHours(0, 0, 0, 0);
        debut.setUTCDate(debut.getUTCDate() - 6);
        const commandes = await this.prisma.commande.findMany({
            where: { pressingId, agenceId: { in: agences }, deposeLe: { gte: debut }, statut: { not: constantes_1.STATUT_COMMANDE.CANCELLED } },
            select: { deposeLe: true, montantTotal: true },
        });
        const jours = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(debut);
            d.setUTCDate(debut.getUTCDate() + i);
            jours.push({ date: d.toISOString().slice(0, 10), montant: 0, nombre: 0 });
        }
        for (const c of commandes) {
            const jour = jours.find((j) => j.date === c.deposeLe.toISOString().slice(0, 10));
            if (jour) {
                jour.montant += Number(c.montantTotal);
                jour.nombre += 1;
            }
        }
        return jours;
    }
};
exports.TableauDeBordController = TableauDeBordController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __param(1, (0, common_1.Query)('agenceId', entier_optionnel_pipe_1.EntierOptionnelPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], TableauDeBordController.prototype, "indicateurs", null);
exports.TableauDeBordController = TableauDeBordController = __decorate([
    (0, common_1.Controller)('tableau-de-bord'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.TABLEAU_DE_BORD_VOIR.code),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TableauDeBordController);
let TableauDeBordModule = class TableauDeBordModule {
};
exports.TableauDeBordModule = TableauDeBordModule;
exports.TableauDeBordModule = TableauDeBordModule = __decorate([
    (0, common_1.Module)({ controllers: [TableauDeBordController] })
], TableauDeBordModule);
//# sourceMappingURL=tableau-de-bord.module.js.map