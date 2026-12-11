"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatMontant = exports.arrondir = void 0;
exports.sessionOuverte = sessionOuverte;
exports.enregistrerMouvement = enregistrerMouvement;
exports.totauxSession = totauxSession;
const common_1 = require("@nestjs/common");
const constantes_1 = require("./constantes");
const arrondir = (n) => Math.round(n * 100) / 100;
exports.arrondir = arrondir;
const formatMontant = (n) => `${new Intl.NumberFormat('fr-FR').format(n).replace(/\s/g, ' ')} F`;
exports.formatMontant = formatMontant;
async function sessionOuverte(tx, pressingId, agenceId, utilisateurId) {
    await tx.$executeRaw `
    MERGE [dbo].[sessions_caisse] WITH (HOLDLOCK) AS c
    USING (SELECT ${pressingId} AS pressing_id, ${agenceId} AS agence_id, ${utilisateurId} AS utilisateur_id) AS s
      ON c.pressing_id = s.pressing_id AND c.agence_id = s.agence_id AND c.utilisateur_id = s.utilisateur_id AND c.statut = 'OUVERTE'
    WHEN NOT MATCHED THEN INSERT (pressing_id, agence_id, utilisateur_id, fond_de_caisse, statut)
      VALUES (s.pressing_id, s.agence_id, s.utilisateur_id, 0, 'OUVERTE');`;
    const session = await tx.sessionCaisse.findFirstOrThrow({
        where: { pressingId, agenceId, utilisateurId, statut: 'OUVERTE' },
        select: { id: true },
    });
    return session.id;
}
async function enregistrerMouvement(tx, m) {
    const montant = (0, exports.arrondir)(m.montant);
    if (!(montant > 0))
        throw new common_1.BadRequestException('Le montant doit être positif');
    const c = await tx.commande.findUniqueOrThrow({
        where: { id: m.commandeId },
        select: { agenceId: true, statut: true, montantPaye: true, montantTotal: true },
    });
    if (c.statut === constantes_1.STATUT_COMMANDE.CANCELLED)
        throw new common_1.BadRequestException('Commande annulée : aucun mouvement de caisse possible');
    const paye = Number(c.montantPaye);
    const total = Number(c.montantTotal);
    const estPaiement = m.type === constantes_1.TYPE_PAIEMENT.PAIEMENT;
    if (estPaiement && montant > (0, exports.arrondir)(total - paye)) {
        throw new common_1.BadRequestException(total - paye <= 0
            ? 'Cette commande est déjà entièrement payée'
            : `Le montant dépasse le reste à payer (${(0, exports.formatMontant)((0, exports.arrondir)(total - paye))})`);
    }
    if (!estPaiement && montant > paye) {
        throw new common_1.BadRequestException(`Le remboursement dépasse le montant payé (${(0, exports.formatMontant)(paye)})`);
    }
    let montantRecu = null;
    if (m.montantRecu != null && estPaiement) {
        if (m.moyen !== constantes_1.MOYEN_PAIEMENT.ESPECES)
            throw new common_1.BadRequestException('Le montant reçu ne concerne que les espèces');
        montantRecu = (0, exports.arrondir)(m.montantRecu);
        if (montantRecu < montant)
            throw new common_1.BadRequestException(`Montant reçu insuffisant : il manque ${(0, exports.formatMontant)((0, exports.arrondir)(montant - montantRecu))}`);
    }
    const nouveauPaye = (0, exports.arrondir)(estPaiement ? paye + montant : paye - montant);
    const maj = await tx.commande.updateMany({
        where: { id: m.commandeId, montantPaye: c.montantPaye },
        data: { montantPaye: nouveauPaye, solde: (0, exports.arrondir)(total - nouveauPaye) },
    });
    if (maj.count === 0) {
        throw new common_1.ConflictException('Cette commande vient d’être encaissée depuis un autre poste. Rechargez puis vérifiez le solde.');
    }
    const sessionCaisseId = await sessionOuverte(tx, m.pressingId, c.agenceId, m.utilisateurId);
    return tx.paiement.create({
        data: {
            pressingId: m.pressingId,
            commandeId: m.commandeId,
            sessionCaisseId,
            type: m.type,
            montant,
            moyen: m.moyen,
            reference: m.reference?.trim() || null,
            montantRecu,
            motif: m.motif?.trim() || null,
            autoriseParId: estPaiement ? null : m.utilisateurId,
            recuParId: m.utilisateurId,
        },
    });
}
function totauxSession(fondDeCaisse, mouvements) {
    const parMoyen = {};
    for (const moyen of Object.values(constantes_1.MOYEN_PAIEMENT))
        parMoyen[moyen] = { encaisse: 0, rembourse: 0, net: 0, nombre: 0 };
    for (const mv of mouvements) {
        if (mv.statut !== 'CONFIRME')
            continue;
        const ligne = parMoyen[mv.moyen] ?? (parMoyen[mv.moyen] = { encaisse: 0, rembourse: 0, net: 0, nombre: 0 });
        const montant = Number(mv.montant);
        if (mv.type === constantes_1.TYPE_PAIEMENT.REMBOURSEMENT)
            ligne.rembourse = (0, exports.arrondir)(ligne.rembourse + montant);
        else
            ligne.encaisse = (0, exports.arrondir)(ligne.encaisse + montant);
        ligne.net = (0, exports.arrondir)(ligne.encaisse - ligne.rembourse);
        ligne.nombre += 1;
    }
    const totalEncaisse = (0, exports.arrondir)(Object.values(parMoyen).reduce((s, l) => s + l.encaisse, 0));
    const totalRembourse = (0, exports.arrondir)(Object.values(parMoyen).reduce((s, l) => s + l.rembourse, 0));
    return {
        parMoyen,
        totalEncaisse,
        totalRembourse,
        totalNet: (0, exports.arrondir)(totalEncaisse - totalRembourse),
        especesAttendues: (0, exports.arrondir)(fondDeCaisse + parMoyen[constantes_1.MOYEN_PAIEMENT.ESPECES].net),
    };
}
//# sourceMappingURL=caisse.js.map