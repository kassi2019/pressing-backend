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
exports.CaisseModule = exports.CaisseController = exports.PaiementsController = exports.CaisseService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const caisse_1 = require("../common/caisse");
const idempotence_1 = require("../common/idempotence");
const reponse_1 = require("../common/reponse");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
const commandes_module_1 = require("../commandes/commandes.module");
const commandes_service_1 = require("../commandes/commandes.service");
const commandes_module_2 = require("../commandes/commandes.module");
const caisse_dto_1 = require("./caisse.dto");
const TAILLE_PAGE = 50;
const personne = { select: { id: true, matricule: true, nom: true, prenoms: true } };
function periode(du, au) {
    if (!du && !au)
        return undefined;
    const fin = au ? new Date(au) : undefined;
    if (fin)
        fin.setUTCHours(23, 59, 59, 999);
    return { gte: du ? new Date(du) : undefined, lte: fin };
}
let CaisseService = class CaisseService {
    constructor(prisma, audit, commandes, impressions) {
        this.prisma = prisma;
        this.audit = audit;
        this.commandes = commandes;
        this.impressions = impressions;
        this.superviseur = (u) => u.permissions.includes(permissions_1.PERMISSIONS.CAISSE_SUPERVISER.code);
    }
    async commandeAccessible(u, commandeId) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const c = await this.prisma.commande.findFirst({ where: { id: commandeId, pressingId }, select: { id: true, agenceId: true, numero: true, statut: true } });
        if (!c)
            throw new common_1.NotFoundException('Commande introuvable');
        (0, utilisateur_connecte_1.verifierAccesAgence)(u, c.agenceId);
        return c;
    }
    async encaisser(u, commandeId, dto, cle) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const c = await this.commandeAccessible(u, commandeId);
        const { id, deja } = await (0, idempotence_1.executerUneFois)(this.prisma, pressingId, cle, `POST /commandes/${commandeId}/paiements`, async (tx) => {
            const p = await (0, caisse_1.enregistrerMouvement)(tx, {
                pressingId, commandeId, utilisateurId: u.id, type: constantes_1.TYPE_PAIEMENT.PAIEMENT,
                montant: dto.montant, moyen: dto.moyen, reference: dto.reference, montantRecu: dto.montantRecu,
            });
            return p.id;
        });
        if (!deja) {
            await this.audit.enregistrer({
                pressingId, utilisateurId: u.id, action: 'PAIEMENT', entite: 'Commande', entiteId: commandeId,
                details: { numero: c.numero, paiementId: id, montant: dto.montant, moyen: dto.moyen },
            });
        }
        return { paiementId: id, deja, commande: await this.commandes.detail(u, commandeId) };
    }
    async rembourser(u, commandeId, dto, cle) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const c = await this.commandeAccessible(u, commandeId);
        if (c.statut === constantes_1.STATUT_COMMANDE.DELIVERED) {
            throw new common_1.BadRequestException('Commande déjà remise au client : un dédommagement passera par une réclamation.');
        }
        const motif = dto.motif.trim();
        if (!motif)
            throw new common_1.BadRequestException('Le motif du remboursement est obligatoire');
        const { id, deja } = await (0, idempotence_1.executerUneFois)(this.prisma, pressingId, cle, `POST /commandes/${commandeId}/remboursements`, async (tx) => {
            const p = await (0, caisse_1.enregistrerMouvement)(tx, {
                pressingId, commandeId, utilisateurId: u.id, type: constantes_1.TYPE_PAIEMENT.REMBOURSEMENT,
                montant: dto.montant, moyen: dto.moyen, reference: dto.reference, motif,
            });
            return p.id;
        });
        if (!deja) {
            await this.audit.enregistrer({
                pressingId, utilisateurId: u.id, action: 'REMBOURSEMENT', entite: 'Commande', entiteId: commandeId,
                details: { numero: c.numero, paiementId: id, montant: dto.montant, moyen: dto.moyen, motif },
            });
        }
        return { paiementId: id, deja, commande: await this.commandes.detail(u, commandeId) };
    }
    async mesSessions(u) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const sessions = await this.prisma.sessionCaisse.findMany({
            where: { pressingId, utilisateurId: u.id, statut: 'OUVERTE' },
            orderBy: { ouverteLe: 'asc' },
            include: {
                agence: { select: { id: true, code: true, nom: true } },
                paiements: { select: { type: true, moyen: true, montant: true, statut: true } },
            },
        });
        return sessions.map(({ paiements, ...s }) => ({
            ...s,
            nbOperations: paiements.length,
            totaux: (0, caisse_1.totauxSession)(Number(s.fondDeCaisse), paiements),
        }));
    }
    async ouvrir(u, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        (0, utilisateur_connecte_1.verifierAccesAgence)(u, dto.agenceId);
        const agence = await this.prisma.agence.findFirst({ where: { id: dto.agenceId, pressingId, actif: true }, select: { id: true, nom: true } });
        if (!agence)
            throw new common_1.BadRequestException('Agence inconnue ou désactivée');
        const existante = await this.prisma.sessionCaisse.findFirst({
            where: { pressingId, agenceId: dto.agenceId, utilisateurId: u.id, statut: 'OUVERTE' },
            select: { id: true },
        });
        if (existante) {
            throw new common_1.ConflictException({ message: `Votre caisse est déjà ouverte à ${agence.nom}`, donnees: { sessionId: existante.id } });
        }
        let session;
        try {
            session = await this.prisma.sessionCaisse.create({
                data: { pressingId, agenceId: dto.agenceId, utilisateurId: u.id, fondDeCaisse: (0, caisse_1.arrondir)(dto.fondDeCaisse), statut: 'OUVERTE' },
            });
        }
        catch (e) {
            if (e instanceof client_1.Prisma.PrismaClientKnownRequestError && e.code === 'P2002')
                throw new common_1.ConflictException('Votre caisse vient d’être ouverte');
            throw e;
        }
        await this.audit.enregistrer({
            pressingId, utilisateurId: u.id, action: 'OUVERTURE_CAISSE', entite: 'SessionCaisse', entiteId: session.id,
            details: { agence: agence.nom, fondDeCaisse: dto.fondDeCaisse },
        });
        return session;
    }
    async modifierFond(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const s = await this.prisma.sessionCaisse.findFirst({ where: { id, pressingId }, include: { _count: { select: { paiements: true } } } });
        if (!s)
            throw new common_1.NotFoundException('Session de caisse introuvable');
        if (s.utilisateurId !== u.id)
            throw new common_1.ForbiddenException('Seul le titulaire de la caisse peut modifier son fond');
        if (s.statut !== 'OUVERTE')
            throw new common_1.BadRequestException('Cette caisse est clôturée');
        if (s._count.paiements > 0) {
            throw new common_1.BadRequestException('Des opérations sont déjà enregistrées : le fond ne peut plus changer. Expliquez l’écart à la clôture.');
        }
        const maj = await this.prisma.sessionCaisse.update({ where: { id }, data: { fondDeCaisse: (0, caisse_1.arrondir)(dto.fondDeCaisse) } });
        await this.audit.enregistrer({
            pressingId, utilisateurId: u.id, action: 'MODIFICATION', entite: 'SessionCaisse', entiteId: id,
            details: { fondDeCaisse: { avant: Number(s.fondDeCaisse), apres: dto.fondDeCaisse } },
        });
        return maj;
    }
    async sessionAccessible(u, id) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const s = await this.prisma.sessionCaisse.findFirst({ where: { id, pressingId } });
        if (!s)
            throw new common_1.NotFoundException('Session de caisse introuvable');
        if (s.utilisateurId !== u.id) {
            if (!this.superviseur(u))
                throw new common_1.ForbiddenException("Cette caisse n'est pas la vôtre");
            (0, utilisateur_connecte_1.verifierAccesAgence)(u, s.agenceId);
        }
        return s;
    }
    async rapport(u, id) {
        await this.sessionAccessible(u, id);
        const s = await this.prisma.sessionCaisse.findUniqueOrThrow({
            where: { id },
            include: {
                utilisateur: personne,
                agence: { select: { id: true, code: true, nom: true, adresse: true, telephone: true } },
                pressing: { select: { nom: true, telephone: true, enteteTicket: true, logoUrl: true, devise: true } },
                paiements: {
                    orderBy: { payeLe: 'asc' },
                    include: { commande: { select: { id: true, numero: true, client: { select: { nomComplet: true } } } } },
                },
            },
        });
        const totaux = (0, caisse_1.totauxSession)(Number(s.fondDeCaisse), s.paiements);
        const attendu = s.statut === 'CLOTUREE' ? Number(s.montantAttendu) : totaux.especesAttendues;
        return {
            ...s,
            totaux,
            montantAttendu: attendu,
            ecart: s.statut === 'CLOTUREE' ? (0, caisse_1.arrondir)(Number(s.montantCompte) - attendu) : null,
            modifiable: s.statut === 'OUVERTE' && (s.utilisateurId === u.id || this.superviseur(u)),
        };
    }
    async cloturer(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const s = await this.sessionAccessible(u, id);
        if (s.utilisateurId === u.id && !u.permissions.includes(permissions_1.PERMISSIONS.CAISSE_CLOTURER.code) && !this.superviseur(u)) {
            throw new common_1.ForbiddenException("Vous n'avez pas le droit de clôturer une caisse");
        }
        if (s.statut !== 'OUVERTE')
            throw new common_1.BadRequestException('Cette caisse est déjà clôturée');
        const mouvements = await this.prisma.paiement.findMany({ where: { sessionCaisseId: id }, select: { type: true, moyen: true, montant: true, statut: true } });
        const totaux = (0, caisse_1.totauxSession)(Number(s.fondDeCaisse), mouvements);
        const compte = (0, caisse_1.arrondir)(dto.montantCompte);
        const ecart = (0, caisse_1.arrondir)(compte - totaux.especesAttendues);
        const observations = dto.observations?.trim() || null;
        if (ecart !== 0 && !observations) {
            throw new common_1.BadRequestException({
                message: `Écart de ${ecart > 0 ? '+' : '−'}${(0, caisse_1.formatMontant)(Math.abs(ecart))} entre les espèces comptées et attendues : expliquez-le dans les observations.`,
                donnees: { ecart, especesAttendues: totaux.especesAttendues },
            });
        }
        const maj = await this.prisma.sessionCaisse.updateMany({
            where: { id, statut: 'OUVERTE' },
            data: { statut: 'CLOTUREE', clotureeLe: new Date(), montantAttendu: totaux.especesAttendues, montantCompte: compte, observations },
        });
        if (maj.count === 0)
            throw new common_1.ConflictException('Cette caisse vient d’être clôturée');
        await this.audit.enregistrer({
            pressingId, utilisateurId: u.id, action: 'CLOTURE_CAISSE', entite: 'SessionCaisse', entiteId: id,
            details: {
                titulaire: s.utilisateurId, attendu: totaux.especesAttendues, compte, ecart, observations,
                parQuelquUnDAutre: s.utilisateurId !== u.id || undefined,
            },
        });
        return this.rapport(u, id);
    }
    async lister(u, f) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        if (f.agenceId)
            (0, utilisateur_connecte_1.verifierAccesAgence)(u, f.agenceId);
        const where = {
            pressingId,
            agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds },
            statut: f.statut,
            ouverteLe: periode(f.du, f.au),
        };
        if (!this.superviseur(u))
            where.utilisateurId = u.id;
        else if (f.utilisateurId)
            where.utilisateurId = f.utilisateurId;
        const page = f.page ?? 1;
        const [total, sessions] = await Promise.all([
            this.prisma.sessionCaisse.count({ where }),
            this.prisma.sessionCaisse.findMany({
                where,
                orderBy: [{ statut: 'desc' }, { ouverteLe: 'desc' }],
                skip: (page - 1) * TAILLE_PAGE,
                take: TAILLE_PAGE,
                include: { utilisateur: personne, agence: { select: { id: true, nom: true } } },
            }),
        ]);
        const mouvements = sessions.length
            ? await this.prisma.paiement.findMany({
                where: { sessionCaisseId: { in: sessions.map((s) => s.id) } },
                select: { sessionCaisseId: true, type: true, moyen: true, montant: true, statut: true },
            })
            : [];
        const elements = sessions.map((s) => {
            const totaux = (0, caisse_1.totauxSession)(Number(s.fondDeCaisse), mouvements.filter((m) => m.sessionCaisseId === s.id));
            const attendu = s.statut === 'CLOTUREE' ? Number(s.montantAttendu) : totaux.especesAttendues;
            return {
                ...s,
                totalNet: totaux.totalNet,
                nbOperations: mouvements.filter((m) => m.sessionCaisseId === s.id).length,
                montantAttendu: attendu,
                ecart: s.statut === 'CLOTUREE' ? (0, caisse_1.arrondir)(Number(s.montantCompte) - attendu) : null,
            };
        });
        return { elements, total, page, taille: TAILLE_PAGE };
    }
    async operations(u, f) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        if (f.agenceId)
            (0, utilisateur_connecte_1.verifierAccesAgence)(u, f.agenceId);
        const where = {
            pressingId,
            commande: { agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds } },
            sessionCaisseId: f.sessionId,
            moyen: f.moyen,
            type: f.type,
            payeLe: periode(f.du, f.au),
        };
        if (!this.superviseur(u))
            where.recuParId = u.id;
        const page = f.page ?? 1;
        const [total, elements, sommes] = await Promise.all([
            this.prisma.paiement.count({ where }),
            this.prisma.paiement.findMany({
                where,
                orderBy: { payeLe: 'desc' },
                skip: (page - 1) * TAILLE_PAGE,
                take: TAILLE_PAGE,
                include: {
                    recuPar: personne,
                    commande: { select: { id: true, numero: true, client: { select: { nomComplet: true } }, agence: { select: { nom: true } } } },
                },
            }),
            this.prisma.paiement.groupBy({ by: ['type'], where: { ...where, statut: 'CONFIRME' }, _sum: { montant: true } }),
        ]);
        const somme = (type) => Number(sommes.find((s) => s.type === type)?._sum.montant ?? 0);
        const encaisse = somme(constantes_1.TYPE_PAIEMENT.PAIEMENT);
        const rembourse = somme(constantes_1.TYPE_PAIEMENT.REMBOURSEMENT);
        return { elements, total, page, taille: TAILLE_PAGE, totaux: { encaisse, rembourse, net: (0, caisse_1.arrondir)(encaisse - rembourse) } };
    }
    async imprimerCloture(u, id) {
        const session = await this.rapport(u, id);
        if (session.statut !== 'CLOTUREE')
            throw new common_1.BadRequestException('Clôturez la caisse avant d’imprimer le ticket de clôture');
        const impression = await this.impressions.enregistrer(u, { commandeId: null, typeDocument: 'CLOTURE_CAISSE', referenceId: String(id) });
        return { impression, session };
    }
};
exports.CaisseService = CaisseService;
exports.CaisseService = CaisseService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        commandes_service_1.CommandesService,
        commandes_module_2.ImpressionsService])
], CaisseService);
let PaiementsController = class PaiementsController {
    constructor(service) {
        this.service = service;
    }
    async encaisser(id, dto, u, cle) {
        const r = await this.service.encaisser(u, id, dto, cle);
        return (0, reponse_1.avecMessage)(r, r.deja ? 'Paiement déjà enregistré' : `${(0, caisse_1.formatMontant)(dto.montant)} encaissés`);
    }
    async rembourser(id, dto, u, cle) {
        const r = await this.service.rembourser(u, id, dto, cle);
        return (0, reponse_1.avecMessage)(r, r.deja ? 'Remboursement déjà enregistré' : `${(0, caisse_1.formatMontant)(dto.montant)} remboursés`);
    }
};
exports.PaiementsController = PaiementsController;
__decorate([
    (0, common_1.Post)(':id/paiements'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CAISSE_ENCAISSER.code),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __param(3, (0, common_1.Headers)('idempotency-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, caisse_dto_1.EncaisserDto, Object, String]),
    __metadata("design:returntype", Promise)
], PaiementsController.prototype, "encaisser", null);
__decorate([
    (0, common_1.Post)(':id/remboursements'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CAISSE_REMBOURSER.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __param(3, (0, common_1.Headers)('idempotency-key')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, caisse_dto_1.RembourserDto, Object, String]),
    __metadata("design:returntype", Promise)
], PaiementsController.prototype, "rembourser", null);
exports.PaiementsController = PaiementsController = __decorate([
    (0, common_1.Controller)('commandes'),
    __metadata("design:paramtypes", [CaisseService])
], PaiementsController);
let CaisseController = class CaisseController {
    constructor(service) {
        this.service = service;
    }
    mesSessions(u) {
        return this.service.mesSessions(u);
    }
    async ouvrir(dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.ouvrir(u, dto), `Caisse ouverte avec un fond de ${(0, caisse_1.formatMontant)(dto.fondDeCaisse)}`);
    }
    async modifierFond(id, dto, u) {
        return (0, reponse_1.avecMessage)(await this.service.modifierFond(u, id, dto), 'Fond de caisse modifié');
    }
    lister(f, u) {
        return this.service.lister(u, f);
    }
    rapport(id, u) {
        return this.service.rapport(u, id);
    }
    async cloturer(id, dto, u) {
        const r = await this.service.cloturer(u, id, dto);
        return (0, reponse_1.avecMessage)(r, r.ecart ? `Caisse clôturée avec un écart de ${(0, caisse_1.formatMontant)(r.ecart)}` : 'Caisse clôturée sans écart');
    }
    imprimer(id, u) {
        return this.service.imprimerCloture(u, id);
    }
    operations(f, u) {
        return this.service.operations(u, f);
    }
};
exports.CaisseController = CaisseController;
__decorate([
    (0, common_1.Get)('mes-sessions'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.CAISSE_ENCAISSER.code, permissions_1.PERMISSIONS.CAISSE_CLOTURER.code, permissions_1.PERMISSIONS.CAISSE_SUPERVISER.code),
    __param(0, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CaisseController.prototype, "mesSessions", null);
__decorate([
    (0, common_1.Post)('sessions'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CAISSE_CLOTURER.code),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [caisse_dto_1.OuvrirSessionDto, Object]),
    __metadata("design:returntype", Promise)
], CaisseController.prototype, "ouvrir", null);
__decorate([
    (0, common_1.Patch)('sessions/:id'),
    (0, decorateurs_1.Permissions)(permissions_1.PERMISSIONS.CAISSE_CLOTURER.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, caisse_dto_1.ModifierFondDto, Object]),
    __metadata("design:returntype", Promise)
], CaisseController.prototype, "modifierFond", null);
__decorate([
    (0, common_1.Get)('sessions'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.CAISSE_CLOTURER.code, permissions_1.PERMISSIONS.CAISSE_SUPERVISER.code, permissions_1.PERMISSIONS.RAPPORTS_CAISSE.code),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [caisse_dto_1.RechercheSessionsDto, Object]),
    __metadata("design:returntype", void 0)
], CaisseController.prototype, "lister", null);
__decorate([
    (0, common_1.Get)('sessions/:id'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.CAISSE_ENCAISSER.code, permissions_1.PERMISSIONS.CAISSE_CLOTURER.code, permissions_1.PERMISSIONS.CAISSE_SUPERVISER.code, permissions_1.PERMISSIONS.RAPPORTS_CAISSE.code),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], CaisseController.prototype, "rapport", null);
__decorate([
    (0, common_1.Post)('sessions/:id/cloture'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.CAISSE_CLOTURER.code, permissions_1.PERMISSIONS.CAISSE_SUPERVISER.code),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, caisse_dto_1.CloturerSessionDto, Object]),
    __metadata("design:returntype", Promise)
], CaisseController.prototype, "cloturer", null);
__decorate([
    (0, common_1.Post)('sessions/:id/impressions'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.CAISSE_CLOTURER.code, permissions_1.PERMISSIONS.CAISSE_SUPERVISER.code, permissions_1.PERMISSIONS.RAPPORTS_CAISSE.code),
    (0, decorateurs_1.AutoriseSiSuspendu)(),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], CaisseController.prototype, "imprimer", null);
__decorate([
    (0, common_1.Get)('operations'),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.CAISSE_ENCAISSER.code, permissions_1.PERMISSIONS.CAISSE_SUPERVISER.code, permissions_1.PERMISSIONS.RAPPORTS_CAISSE.code),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [caisse_dto_1.RechercheOperationsDto, Object]),
    __metadata("design:returntype", void 0)
], CaisseController.prototype, "operations", null);
exports.CaisseController = CaisseController = __decorate([
    (0, common_1.Controller)('caisse'),
    __metadata("design:paramtypes", [CaisseService])
], CaisseController);
let CaisseModule = class CaisseModule {
};
exports.CaisseModule = CaisseModule;
exports.CaisseModule = CaisseModule = __decorate([
    (0, common_1.Module)({
        imports: [commandes_module_1.CommandesModule],
        controllers: [PaiementsController, CaisseController],
        providers: [CaisseService],
    })
], CaisseModule);
//# sourceMappingURL=caisse.module.js.map