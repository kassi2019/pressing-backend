"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normaliserMatricule = void 0;
exports.prochainMatricule = prochainMatricule;
exports.prochainMatriculeAdmin = prochainMatriculeAdmin;
const constantes_1 = require("./constantes");
const formater = (prefixe, numero) => `${prefixe}-${String(numero).padStart(4, '0')}`;
async function prochainMatricule(tx, pressingId) {
    const pressing = await tx.pressing.update({
        where: { id: pressingId },
        data: { dernierMatricule: { increment: 1 } },
        select: { code: true, dernierMatricule: true },
    });
    return formater(pressing.code, pressing.dernierMatricule);
}
async function prochainMatriculeAdmin(tx) {
    const dernier = await tx.utilisateur.findFirst({
        where: { matricule: { startsWith: `${constantes_1.PREFIXE_MATRICULE_ADMIN}-` } },
        orderBy: { matricule: 'desc' },
        select: { matricule: true },
    });
    const numero = dernier ? Number(dernier.matricule.split('-')[1]) + 1 : 1;
    return formater(constantes_1.PREFIXE_MATRICULE_ADMIN, numero);
}
const normaliserMatricule = (saisie) => saisie.trim().toUpperCase().replace(/\s+/g, '');
exports.normaliserMatricule = normaliserMatricule;
//# sourceMappingURL=matricule.js.map