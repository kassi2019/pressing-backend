"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chargerUtilisateurConnecte = chargerUtilisateurConnecte;
exports.exigerPressing = exigerPressing;
exports.verifierAccesAgence = verifierAccesAgence;
const common_1 = require("@nestjs/common");
const permissions_1 = require("../common/permissions");
const abonnement_1 = require("../common/abonnement");
const fonctionnalites_1 = require("../common/fonctionnalites");
const menus_1 = require("../common/menus");
async function chargerUtilisateurConnecte(prisma, utilisateurId) {
    const u = await prisma.utilisateur.findUnique({
        where: { id: utilisateurId },
        include: {
            pressing: { select: { id: true, code: true, nom: true, statut: true, logoUrl: true, modeCircuit: true, typeImprimante: true, finEssaiLe: true } },
            utilisateursRoles: {
                include: { role: { include: { rolesPermissions: { include: { permission: true } } } } },
            },
            utilisateursAgences: { include: { agence: { select: { id: true, code: true, nom: true, actif: true } } } },
            utilisateursMenus: { select: { menuCode: true } },
        },
    });
    if (!u)
        return null;
    const roles = u.utilisateursRoles.map((ur) => ur.role);
    const permissions = new Set();
    for (const role of roles) {
        for (const rp of role.rolesPermissions)
            permissions.add(rp.permission.code);
    }
    const menus = u.utilisateursMenus.length ? u.utilisateursMenus.map((m) => m.menuCode) : null;
    if (menus)
        (0, menus_1.permissionsDesMenus)(menus).forEach((p) => permissions.add(p));
    if (u.estAdminPlateforme)
        permissions_1.PERMISSIONS_ADMIN_PLATEFORME.forEach((p) => permissions.add(p));
    let fonctionnalites = null;
    if (u.pressingId && (0, abonnement_1.abonnementsActifs)()) {
        const abonnement = await (0, abonnement_1.abonnementEnCours)(prisma, u.pressingId);
        if (abonnement) {
            fonctionnalites = (0, fonctionnalites_1.lireFonctionnalites)(abonnement.fonctionnalites);
            (0, fonctionnalites_1.permissionsHorsForfait)(fonctionnalites).forEach((p) => permissions.delete(p));
        }
    }
    let agences = [];
    if (u.pressingId) {
        if (roles.some((r) => r.code === permissions_1.ROLE_TOUTES_AGENCES)) {
            agences = await prisma.agence.findMany({
                where: { pressingId: u.pressingId, actif: true },
                select: { id: true, code: true, nom: true },
                orderBy: { nom: 'asc' },
            });
        }
        else {
            agences = u.utilisateursAgences
                .filter((ua) => ua.agence.actif)
                .map(({ agence }) => ({ id: agence.id, code: agence.code, nom: agence.nom }))
                .sort((a, b) => a.nom.localeCompare(b.nom));
        }
    }
    return {
        id: u.id,
        matricule: u.matricule,
        nom: u.nom,
        prenoms: u.prenoms,
        email: u.email,
        telephone: u.telephone,
        estAdminPlateforme: u.estAdminPlateforme,
        doitChangerMdp: u.doitChangerMdp,
        actif: u.actif,
        pressingId: u.pressingId,
        pressing: u.pressing,
        roles: roles.map((r) => ({ code: r.code, libelle: r.libelle })),
        permissions: [...permissions].sort(),
        menus,
        aPhoto: !!u.photoCle,
        photoVersion: u.photoCle ? u.modifieLe.getTime() : null,
        agences,
        agenceIds: agences.map((a) => a.id),
        abonnementsActifs: (0, abonnement_1.abonnementsActifs)(),
        fonctionnalites,
    };
}
function exigerPressing(utilisateur) {
    if (!utilisateur.pressingId) {
        throw new common_1.ForbiddenException("Cette fonction est réservée au personnel d'un pressing.");
    }
    return utilisateur.pressingId;
}
function verifierAccesAgence(utilisateur, agenceId) {
    if (!utilisateur.agenceIds.includes(agenceId)) {
        throw new common_1.ForbiddenException("Vous n'avez pas accès à cette agence.");
    }
}
//# sourceMappingURL=utilisateur-connecte.js.map