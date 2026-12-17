"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.abonnementsActifs = void 0;
exports.conditionsFormule = conditionsFormule;
exports.abonnementEnCours = abonnementEnCours;
exports.verifierLimiteAgences = verifierLimiteAgences;
exports.verifierLimiteUtilisateurs = verifierLimiteUtilisateurs;
exports.debutDuMois = debutDuMois;
exports.verifierLimiteCommandes = verifierLimiteCommandes;
const common_1 = require("@nestjs/common");
const constantes_1 = require("./constantes");
const abonnementsActifs = () => process.env.ABONNEMENTS_ACTIFS === 'true';
exports.abonnementsActifs = abonnementsActifs;
function conditionsFormule(formule) {
    return {
        prixAbonnement: formule.prixAbonnement,
        dureeMois: formule.dureeMois,
        fonctionnalites: formule.fonctionnalites,
        maxAgences: formule.maxAgences,
        maxUtilisateurs: formule.maxUtilisateurs,
        maxCommandesParMois: formule.maxCommandesParMois,
    };
}
async function abonnementEnCours(prisma, pressingId) {
    const maintenant = new Date();
    return prisma.abonnement.findFirst({
        where: {
            pressingId,
            statut: constantes_1.STATUT_ABONNEMENT.ACTIF,
            debutLe: { lte: maintenant },
            OR: [{ finLe: null }, { finLe: { gte: maintenant } }],
        },
        orderBy: { debutLe: 'desc' },
        include: { formule: { select: { code: true, libelle: true } } },
    });
}
async function verifierLimiteAgences(prisma, pressingId) {
    if (!(0, exports.abonnementsActifs)())
        return;
    const abonnement = await abonnementEnCours(prisma, pressingId);
    if (abonnement?.maxAgences == null)
        return;
    const nombre = await prisma.agence.count({ where: { pressingId, actif: true } });
    if (nombre >= abonnement.maxAgences) {
        throw new common_1.ForbiddenException(`Votre formule « ${abonnement.formule.libelle} » est limitée à ${abonnement.maxAgences} agence(s) active(s).`);
    }
}
async function verifierLimiteUtilisateurs(prisma, pressingId) {
    if (!(0, exports.abonnementsActifs)())
        return;
    const abonnement = await abonnementEnCours(prisma, pressingId);
    if (abonnement?.maxUtilisateurs == null)
        return;
    const nombre = await prisma.utilisateur.count({ where: { pressingId, actif: true } });
    if (nombre >= abonnement.maxUtilisateurs) {
        throw new common_1.ForbiddenException(`Votre formule « ${abonnement.formule.libelle} » est limitée à ${abonnement.maxUtilisateurs} utilisateur(s) actif(s).`);
    }
}
function debutDuMois(date = new Date()) {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}
async function verifierLimiteCommandes(prisma, pressingId) {
    if (!(0, exports.abonnementsActifs)())
        return;
    const abonnement = await abonnementEnCours(prisma, pressingId);
    if (abonnement?.maxCommandesParMois == null)
        return;
    const nombre = await prisma.commande.count({
        where: { pressingId, deposeLe: { gte: debutDuMois() }, statut: { not: constantes_1.STATUT_COMMANDE.CANCELLED } },
    });
    if (nombre >= abonnement.maxCommandesParMois) {
        throw new common_1.ForbiddenException(`Votre formule « ${abonnement.formule.libelle} » est limitée à ${abonnement.maxCommandesParMois} commandes par mois : ` +
            'limite atteinte. Contactez le support pour passer à une formule supérieure.');
    }
}
//# sourceMappingURL=abonnement.js.map