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
exports.RapportsModule = exports.RapportsController = exports.RapportsService = exports.FiltresRapportDto = void 0;
const common_1 = require("@nestjs/common");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma/prisma.service");
const permissions_1 = require("../common/permissions");
const constantes_1 = require("../common/constantes");
const caisse_1 = require("../common/caisse");
const decorateurs_1 = require("../auth/decorateurs");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
const JOURS_MAX = 366;
const personne = { select: { id: true, matricule: true, nom: true, prenoms: true } };
class FiltresRapportDto {
}
exports.FiltresRapportDto = FiltresRapportDto;
__decorate([
    (0, class_validator_1.IsDateString)({}, { message: 'Date de début invalide' }),
    __metadata("design:type", String)
], FiltresRapportDto.prototype, "du", void 0);
__decorate([
    (0, class_validator_1.IsDateString)({}, { message: 'Date de fin invalide' }),
    __metadata("design:type", String)
], FiltresRapportDto.prototype, "au", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], FiltresRapportDto.prototype, "agenceId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], FiltresRapportDto.prototype, "utilisateurId", void 0);
const nomComplet = (p) => [p.prenoms, p.nom].filter(Boolean).join(' ');
const jour = (d) => d.toISOString().slice(0, 10);
function cumuler(table, cle, init, maj) {
    let ligne = table.get(cle);
    if (!ligne)
        table.set(cle, (ligne = init()));
    maj(ligne);
}
let RapportsService = class RapportsService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async rapport(u, f) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const peut = (code) => u.permissions.includes(code);
        const complet = peut(permissions_1.PERMISSIONS.RAPPORTS_FINANCIERS.code);
        const toutesCaisses = complet || peut(permissions_1.PERMISSIONS.CAISSE_SUPERVISER.code);
        const debut = new Date(`${f.du.slice(0, 10)}T00:00:00.000Z`);
        const fin = new Date(`${f.au.slice(0, 10)}T23:59:59.999Z`);
        if (fin < debut)
            throw new common_1.BadRequestException('La date de fin précède la date de début');
        const nbJours = Math.round((fin.getTime() - debut.getTime()) / 86_400_000);
        if (nbJours > JOURS_MAX)
            throw new common_1.BadRequestException(`Période trop longue : ${JOURS_MAX} jours au maximum`);
        if (f.agenceId)
            (0, utilisateur_connecte_1.verifierAccesAgence)(u, f.agenceId);
        const agences = f.agenceId ? [f.agenceId] : u.agenceIds;
        const utilisateurId = toutesCaisses ? f.utilisateurId : u.id;
        const [encaissements, caisse, utilisateurs] = await Promise.all([
            this.encaissements(pressingId, agences, debut, fin, utilisateurId, complet),
            this.caisse(pressingId, agences, debut, fin, utilisateurId),
            toutesCaisses
                ? this.prisma.utilisateur.findMany({ where: { pressingId }, orderBy: [{ actif: 'desc' }, { nom: 'asc' }], select: { ...personne.select, actif: true } })
                : Promise.resolve([]),
        ]);
        const base = {
            perimetre: complet ? 'COMPLET' : 'CAISSE',
            periode: { du: jour(debut), au: jour(fin), jours: nbJours + 1 },
            filtres: { agenceId: f.agenceId ?? null, utilisateurId: utilisateurId ?? null, utilisateurImpose: !toutesCaisses },
            utilisateurs,
            encaissements,
            caisse,
            genereLe: new Date(),
        };
        if (!complet)
            return base;
        const [activite, soldes, reclamations] = await Promise.all([
            this.activite(pressingId, agences, debut, fin, utilisateurId),
            this.soldes(pressingId, agences, debut, fin, utilisateurId),
            this.reclamations(pressingId, agences, debut, fin),
        ]);
        return { ...base, ...activite, soldes, reclamations };
    }
    async activite(pressingId, agences, debut, fin, utilisateurId) {
        const commandes = await this.prisma.commande.findMany({
            where: { pressingId, agenceId: { in: agences }, deposeLe: { gte: debut, lte: fin }, creeParId: utilisateurId },
            select: {
                id: true, statut: true, priorite: true, deposeLe: true, retraitPrevuLe: true,
                montantTotal: true, montantRemise: true, montantSupplements: true, montantPaye: true, solde: true,
                agence: { select: { id: true, nom: true } },
                creePar: personne,
                vetements: {
                    select: { id: true, statut: true, montantLigne: true, prestation: { select: { nom: true } } },
                },
            },
        });
        const valides = commandes.filter((c) => c.statut !== constantes_1.STATUT_COMMANDE.CANCELLED);
        const parStatut = {};
        for (const c of commandes)
            parStatut[c.statut] = (parStatut[c.statut] ?? 0) + 1;
        const idsVetements = valides.flatMap((c) => c.vetements.filter((v) => v.statut !== constantes_1.STATUT_VETEMENT.CANCELLED).map((v) => v.id));
        const premiersPrets = new Map();
        for (let i = 0; i < idsVetements.length; i += 2000) {
            const lot = await this.prisma.evenementProduction.groupBy({
                by: ['vetementId'],
                where: { pressingId, vetementId: { in: idsVetements.slice(i, i + 2000) }, nouveauStatut: constantes_1.STATUT_VETEMENT.READY },
                _min: { survenuLe: true },
            });
            for (const l of lot)
                if (l._min.survenuLe)
                    premiersPrets.set(l.vetementId, l._min.survenuLe);
        }
        const maintenant = new Date();
        let nbTerminees = 0;
        let totalHeures = 0;
        let nbEcheances = 0;
        let nbRetards = 0;
        let enRetardActuellement = 0;
        for (const c of valides) {
            const vets = c.vetements.filter((v) => v.statut !== constantes_1.STATUT_VETEMENT.CANCELLED);
            const dates = vets.map((v) => premiersPrets.get(v.id));
            const pretLe = vets.length && dates.every(Boolean) ? new Date(Math.max(...dates.map((d) => d.getTime()))) : null;
            if (pretLe) {
                nbTerminees += 1;
                totalHeures += (pretLe.getTime() - c.deposeLe.getTime()) / 3_600_000;
            }
            if (c.retraitPrevuLe && (pretLe || c.retraitPrevuLe < maintenant)) {
                nbEcheances += 1;
                if (pretLe ? pretLe > c.retraitPrevuLe : true)
                    nbRetards += 1;
            }
            if (!pretLe && c.retraitPrevuLe && c.retraitPrevuLe < maintenant
                && [constantes_1.STATUT_COMMANDE.RECEIVED, constantes_1.STATUT_COMMANDE.IN_PROGRESS].includes(c.statut))
                enRetardActuellement += 1;
        }
        const parJour = new Map();
        for (let d = new Date(debut); d <= fin; d.setUTCDate(d.getUTCDate() + 1)) {
            parJour.set(jour(d), { date: jour(d), nombre: 0, montant: 0 });
        }
        const parAgence = new Map();
        const parUtilisateur = new Map();
        const parPrestation = new Map();
        let chiffreAffaires = 0;
        let remises = 0;
        let supplements = 0;
        let nbVetements = 0;
        for (const c of valides) {
            const total = Number(c.montantTotal);
            chiffreAffaires += total;
            remises += Number(c.montantRemise);
            supplements += Number(c.montantSupplements);
            cumuler(parJour, jour(c.deposeLe), () => ({ date: jour(c.deposeLe), nombre: 0, montant: 0 }), (l) => { l.nombre += 1; l.montant += total; });
            cumuler(parAgence, String(c.agence.id), () => ({ agence: c.agence.nom, nombre: 0, montant: 0 }), (l) => { l.nombre += 1; l.montant += total; });
            cumuler(parUtilisateur, String(c.creePar.id), () => ({ utilisateur: nomComplet(c.creePar), matricule: c.creePar.matricule, nombre: 0, montant: 0 }), (l) => { l.nombre += 1; l.montant += total; });
            for (const v of c.vetements) {
                if (v.statut === constantes_1.STATUT_VETEMENT.CANCELLED)
                    continue;
                nbVetements += 1;
                const nom = v.prestation?.nom ?? 'Hors catalogue';
                cumuler(parPrestation, nom, () => ({ prestation: nom, vetements: 0, montant: 0 }), (l) => { l.vetements += 1; l.montant += Number(v.montantLigne); });
            }
        }
        const trierParMontant = (m) => [...m.values()].map((l) => ({ ...l, montant: (0, caisse_1.arrondir)(l.montant) })).sort((a, b) => b.montant - a.montant);
        return {
            commandes: {
                recues: commandes.length,
                annulees: parStatut[constantes_1.STATUT_COMMANDE.CANCELLED] ?? 0,
                express: valides.filter((c) => c.priorite === 'EXPRESS').length,
                parStatut,
                enRetardActuellement,
                terminees: nbTerminees,
                tempsMoyenHeures: nbTerminees ? Math.round((totalHeures / nbTerminees) * 10) / 10 : null,
                echeances: nbEcheances,
                retards: nbRetards,
                tauxRetard: nbEcheances ? Math.round((nbRetards / nbEcheances) * 1000) / 10 : null,
            },
            ventes: {
                chiffreAffaires: (0, caisse_1.arrondir)(chiffreAffaires),
                nbCommandes: valides.length,
                nbVetements,
                panierMoyen: valides.length ? (0, caisse_1.arrondir)(chiffreAffaires / valides.length) : 0,
                remises: (0, caisse_1.arrondir)(remises),
                supplements: (0, caisse_1.arrondir)(supplements),
                resteADu: (0, caisse_1.arrondir)(valides.reduce((s, c) => s + Math.max(0, Number(c.solde)), 0)),
                parJour: [...parJour.values()].map((l) => ({ ...l, montant: (0, caisse_1.arrondir)(l.montant) })),
                parAgence: trierParMontant(parAgence),
                parPrestation: trierParMontant(parPrestation),
                parUtilisateur: trierParMontant(parUtilisateur),
            },
        };
    }
    async encaissements(pressingId, agences, debut, fin, utilisateurId, complet) {
        const paiements = await this.prisma.paiement.findMany({
            where: {
                pressingId, statut: 'CONFIRME', payeLe: { gte: debut, lte: fin }, recuParId: utilisateurId,
                commande: { agenceId: { in: agences } },
            },
            orderBy: { payeLe: 'asc' },
            select: {
                id: true, type: true, moyen: true, montant: true, payeLe: true, motif: true,
                recuPar: personne,
                commande: { select: { id: true, numero: true, client: { select: { nomComplet: true } } } },
                _count: { select: { retraits: true } },
            },
        });
        const parMoyen = new Map();
        const parJour = new Map();
        const parUtilisateur = new Map();
        let encaisse = 0;
        let rembourse = 0;
        let auRetrait = 0;
        for (const p of paiements) {
            const m = Number(p.montant);
            const estRemb = p.type === constantes_1.TYPE_PAIEMENT.REMBOURSEMENT;
            if (estRemb)
                rembourse += m;
            else {
                encaisse += m;
                if (p._count.retraits > 0)
                    auRetrait += m;
            }
            const ajouter = (l) => (estRemb ? (l.rembourse += m) : (l.encaisse += m));
            cumuler(parMoyen, p.moyen, () => ({ moyen: p.moyen, nombre: 0, encaisse: 0, rembourse: 0 }), (l) => { l.nombre += 1; ajouter(l); });
            cumuler(parJour, jour(p.payeLe), () => ({ date: jour(p.payeLe), encaisse: 0, rembourse: 0 }), ajouter);
            cumuler(parUtilisateur, String(p.recuPar.id), () => ({ utilisateur: nomComplet(p.recuPar), matricule: p.recuPar.matricule, nombre: 0, encaisse: 0, rembourse: 0 }), (l) => { l.nombre += 1; ajouter(l); });
        }
        const net = (l) => ({ ...l, encaisse: (0, caisse_1.arrondir)(l.encaisse), rembourse: (0, caisse_1.arrondir)(l.rembourse), net: (0, caisse_1.arrondir)(l.encaisse - l.rembourse) });
        return {
            nombre: paiements.length,
            encaisse: (0, caisse_1.arrondir)(encaisse),
            rembourse: (0, caisse_1.arrondir)(rembourse),
            net: (0, caisse_1.arrondir)(encaisse - rembourse),
            avances: (0, caisse_1.arrondir)(encaisse - auRetrait),
            reglesAuRetrait: (0, caisse_1.arrondir)(auRetrait),
            parMoyen: [...parMoyen.values()].map(net).sort((a, b) => b.net - a.net),
            parJour: [...parJour.values()].map(net),
            parUtilisateur: complet || parUtilisateur.size > 1 ? [...parUtilisateur.values()].map(net).sort((a, b) => b.net - a.net) : [],
            remboursements: paiements
                .filter((p) => p.type === constantes_1.TYPE_PAIEMENT.REMBOURSEMENT)
                .reverse()
                .slice(0, 100)
                .map((p) => ({
                id: p.id, payeLe: p.payeLe, montant: Number(p.montant), moyen: p.moyen, motif: p.motif,
                commande: { id: p.commande.id, numero: p.commande.numero, client: p.commande.client.nomComplet },
                par: nomComplet(p.recuPar),
            })),
        };
    }
    async caisse(pressingId, agences, debut, fin, utilisateurId) {
        const sessions = await this.prisma.sessionCaisse.findMany({
            where: { pressingId, agenceId: { in: agences }, statut: 'CLOTUREE', clotureeLe: { gte: debut, lte: fin }, utilisateurId },
            orderBy: { clotureeLe: 'asc' },
            select: {
                id: true, ouverteLe: true, clotureeLe: true, fondDeCaisse: true, montantAttendu: true, montantCompte: true, observations: true,
                utilisateur: personne,
                agence: { select: { nom: true } },
            },
        });
        const lignes = sessions.map((s) => ({
            id: s.id,
            ouverteLe: s.ouverteLe,
            clotureeLe: s.clotureeLe,
            caissier: nomComplet(s.utilisateur),
            matricule: s.utilisateur.matricule,
            agence: s.agence.nom,
            attendu: Number(s.montantAttendu ?? 0),
            compte: Number(s.montantCompte ?? 0),
            ecart: (0, caisse_1.arrondir)(Number(s.montantCompte ?? 0) - Number(s.montantAttendu ?? 0)),
            observations: s.observations,
        }));
        const ouvertes = await this.prisma.sessionCaisse.count({ where: { pressingId, agenceId: { in: agences }, statut: 'OUVERTE', utilisateurId } });
        return {
            clotures: lignes.length,
            avecEcart: lignes.filter((l) => l.ecart !== 0).length,
            manquants: (0, caisse_1.arrondir)(lignes.filter((l) => l.ecart < 0).reduce((s, l) => s + l.ecart, 0)),
            excedents: (0, caisse_1.arrondir)(lignes.filter((l) => l.ecart > 0).reduce((s, l) => s + l.ecart, 0)),
            caissesOuvertes: ouvertes,
            sessions: lignes,
        };
    }
    async soldes(pressingId, agences, debut, fin, utilisateurId) {
        const ouvertes = { pressingId, agenceId: { in: agences }, statut: { not: constantes_1.STATUT_COMMANDE.CANCELLED }, solde: { gt: 0 } };
        const [total, plusGros, credits] = await Promise.all([
            this.prisma.commande.aggregate({ where: ouvertes, _sum: { solde: true }, _count: true }),
            this.prisma.commande.findMany({
                where: ouvertes,
                orderBy: { solde: 'desc' },
                take: 20,
                select: { id: true, numero: true, statut: true, deposeLe: true, solde: true, client: { select: { id: true, nomComplet: true, telephone: true } } },
            }),
            this.prisma.retrait.findMany({
                where: { pressingId, agenceId: { in: agences }, remisLe: { gte: debut, lte: fin }, soldeRestant: { gt: 0 }, remisParId: utilisateurId },
                orderBy: { remisLe: 'desc' },
                select: {
                    id: true, remisLe: true, soldeRestant: true, motifCredit: true,
                    remisPar: personne,
                    commande: { select: { id: true, numero: true, solde: true, client: { select: { nomComplet: true } } } },
                },
            }),
        ]);
        return {
            totalDu: (0, caisse_1.arrondir)(Number(total._sum.solde ?? 0)),
            nbCommandes: total._count,
            plusGros: plusGros.map((c) => ({ ...c, solde: Number(c.solde) })),
            credits: {
                nombre: credits.length,
                montant: (0, caisse_1.arrondir)(credits.reduce((s, r) => s + Number(r.soldeRestant), 0)),
                liste: credits.slice(0, 50).map((r) => ({
                    id: r.id, remisLe: r.remisLe, montant: Number(r.soldeRestant), motif: r.motifCredit, par: nomComplet(r.remisPar),
                    commande: { id: r.commande.id, numero: r.commande.numero, client: r.commande.client.nomComplet, soldeActuel: Number(r.commande.solde) },
                })),
            },
        };
    }
    async reclamations(pressingId, agences, debut, fin) {
        const where = { pressingId, commande: { agenceId: { in: agences } }, creeLe: { gte: debut, lte: fin } };
        const [parType, parStatut, actives] = await Promise.all([
            this.prisma.reclamation.groupBy({ by: ['type'], where, _count: true }),
            this.prisma.reclamation.groupBy({ by: ['statut'], where, _count: true }),
            this.prisma.reclamation.count({ where: { pressingId, commande: { agenceId: { in: agences } }, statut: { in: constantes_1.STATUTS_RECLAMATION_ACTIFS } } }),
        ]);
        return {
            total: parType.reduce((s, l) => s + l._count, 0),
            parType: Object.fromEntries(parType.map((l) => [l.type, l._count])),
            parStatut: Object.fromEntries(parStatut.map((l) => [l.statut, l._count])),
            activesAujourdhui: actives,
        };
    }
};
exports.RapportsService = RapportsService;
exports.RapportsService = RapportsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RapportsService);
let RapportsController = class RapportsController {
    constructor(service) {
        this.service = service;
    }
    rapport(f, u) {
        return this.service.rapport(u, f);
    }
};
exports.RapportsController = RapportsController;
__decorate([
    (0, common_1.Get)(),
    (0, decorateurs_1.UneDesPermissions)(permissions_1.PERMISSIONS.RAPPORTS_FINANCIERS.code, permissions_1.PERMISSIONS.RAPPORTS_CAISSE.code),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, decorateurs_1.UtilisateurCourant)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [FiltresRapportDto, Object]),
    __metadata("design:returntype", void 0)
], RapportsController.prototype, "rapport", null);
exports.RapportsController = RapportsController = __decorate([
    (0, common_1.Controller)('rapports'),
    __metadata("design:paramtypes", [RapportsService])
], RapportsController);
let RapportsModule = class RapportsModule {
};
exports.RapportsModule = RapportsModule;
exports.RapportsModule = RapportsModule = __decorate([
    (0, common_1.Module)({ controllers: [RapportsController], providers: [RapportsService] })
], RapportsModule);
//# sourceMappingURL=rapports.module.js.map