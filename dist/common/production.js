"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STATUTS_FINAUX = void 0;
exports.etapesDuCircuit = etapesDuCircuit;
exports.etapeSuivante = etapeSuivante;
exports.verifierChangement = verifierChangement;
exports.recalculerStatutCommande = recalculerStatutCommande;
const common_1 = require("@nestjs/common");
const constantes_1 = require("./constantes");
exports.STATUTS_FINAUX = [constantes_1.STATUT_VETEMENT.DELIVERED, constantes_1.STATUT_VETEMENT.CANCELLED];
function etapesDuCircuit(circuit) {
    const etapes = circuit
        ? constantes_1.STATUTS_EN_PRODUCTION.filter((e) => circuit.split(',').includes(e))
        : [...constantes_1.STATUTS_EN_PRODUCTION];
    return [constantes_1.STATUT_VETEMENT.RECEIVED, ...etapes, constantes_1.STATUT_VETEMENT.READY];
}
function etapeSuivante(circuit, statut) {
    const etapes = etapesDuCircuit(circuit);
    const i = etapes.indexOf(statut);
    return i >= 0 && i < etapes.length - 1 ? etapes[i + 1] : null;
}
function verifierChangement(vetement, demande) {
    const { statut } = vetement;
    const { nouveauStatut } = demande;
    const commentaire = demande.commentaire?.trim();
    if (exports.STATUTS_FINAUX.includes(statut)) {
        throw new common_1.BadRequestException(statut === constantes_1.STATUT_VETEMENT.DELIVERED ? 'Ce vêtement a déjà été remis au client' : 'Ce vêtement est annulé');
    }
    if (nouveauStatut === statut)
        throw new common_1.BadRequestException('Le vêtement est déjà à cette étape');
    if (nouveauStatut === constantes_1.STATUT_VETEMENT.DELIVERED)
        throw new common_1.BadRequestException('La remise au client se fait depuis l’écran Retraits');
    if (nouveauStatut === constantes_1.STATUT_VETEMENT.CANCELLED)
        throw new common_1.BadRequestException('L’annulation se fait depuis la commande');
    if (nouveauStatut === constantes_1.STATUT_VETEMENT.ON_HOLD) {
        if (!commentaire)
            throw new common_1.BadRequestException('Indiquez le motif du blocage');
        return { retourArriere: false };
    }
    const etapes = etapesDuCircuit(vetement.circuit);
    const cible = etapes.indexOf(nouveauStatut);
    if (cible < 0)
        throw new common_1.BadRequestException('Cette étape ne fait pas partie du circuit de ce vêtement');
    if (statut === constantes_1.STATUT_VETEMENT.ON_HOLD)
        return { retourArriere: false };
    const actuel = etapes.indexOf(statut);
    const retourArriere = cible < actuel;
    if (retourArriere && !commentaire)
        throw new common_1.BadRequestException('Indiquez la raison du retour à une étape précédente');
    return { retourArriere };
}
async function recalculerStatutCommande(tx, commandeId) {
    const commande = await tx.commande.findUniqueOrThrow({
        where: { id: commandeId },
        select: { statut: true, vetements: { select: { statut: true } } },
    });
    if (commande.statut === constantes_1.STATUT_COMMANDE.CANCELLED)
        return commande.statut;
    const statuts = commande.vetements.map((v) => v.statut).filter((s) => s !== constantes_1.STATUT_VETEMENT.CANCELLED);
    if (statuts.length === 0)
        return commande.statut;
    let nouveau;
    const remis = statuts.filter((s) => s === constantes_1.STATUT_VETEMENT.DELIVERED).length;
    if (remis === statuts.length)
        nouveau = constantes_1.STATUT_COMMANDE.DELIVERED;
    else if (remis > 0)
        nouveau = constantes_1.STATUT_COMMANDE.PARTIALLY_DELIVERED;
    else if (statuts.every((s) => s === constantes_1.STATUT_VETEMENT.READY))
        nouveau = constantes_1.STATUT_COMMANDE.READY;
    else if (statuts.some((s) => s !== constantes_1.STATUT_VETEMENT.RECEIVED))
        nouveau = constantes_1.STATUT_COMMANDE.IN_PROGRESS;
    else
        nouveau = constantes_1.STATUT_COMMANDE.RECEIVED;
    if (nouveau !== commande.statut) {
        await tx.commande.update({ where: { id: commandeId }, data: { statut: nouveau } });
    }
    return nouveau;
}
//# sourceMappingURL=production.js.map