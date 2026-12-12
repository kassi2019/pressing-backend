/**
 * =============================================================================
 * CAISSE — règles communes aux paiements, remboursements et retraits
 * =============================================================================
 * Session de caisse : une par utilisateur et par agence tant qu'elle est
 * ouverte (index unique filtré en base). Elle est ouverte automatiquement au
 * premier encaissement (fond de caisse 0) si l'utilisateur ne l'a pas ouverte
 * lui-même avec un fond. Tous les mouvements y sont rattachés, ce qui permet
 * la clôture : espèces attendues = fond + encaissements − remboursements.
 *
 * Montants (RG-007) : le payé ne dépasse jamais le total (contrôle ici ET par
 * la contrainte CK_commandes_montants). La mise à jour de la commande est
 * conditionnée à l'ancien montant payé : deux caisses qui encaissent la même
 * commande au même moment ne peuvent pas encaisser deux fois le solde.
 * =============================================================================
 */
import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { MOYEN_PAIEMENT, STATUT_COMMANDE, TYPE_PAIEMENT } from './constantes';

/** Arrondi monétaire à 2 décimales. */
export const arrondir = (n: number) => Math.round(n * 100) / 100;

/** 12500 → « 12 500 F » (messages d'erreur). */
export const formatMontant = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n).replace(/\s/g, ' ')} F`;

/**
 * Session ouverte de l'utilisateur dans l'agence, créée si besoin.
 * MERGE … HOLDLOCK : deux encaissements simultanés n'ouvrent pas deux sessions.
 */
export async function sessionOuverte(tx: Prisma.TransactionClient, pressingId: number, agenceId: number, utilisateurId: number) {
  await tx.$executeRaw`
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

export interface Mouvement {
  pressingId: number;
  commandeId: number;
  utilisateurId: number;
  type: 'PAIEMENT' | 'REMBOURSEMENT';
  montant: number;
  moyen: string;
  reference?: string | null;
  /** Espèces : somme remise par le client */
  montantRecu?: number | null;
  /** Remboursement : motif obligatoire (RG-008) */
  motif?: string | null;
}

/**
 * Enregistre un paiement ou un remboursement et met à jour le payé et le
 * solde de la commande. À appeler dans une transaction.
 */
export async function enregistrerMouvement(tx: Prisma.TransactionClient, m: Mouvement) {
  const montant = arrondir(m.montant);
  if (!(montant > 0)) throw new BadRequestException('Le montant doit être positif');

  const c = await tx.commande.findUniqueOrThrow({
    where: { id: m.commandeId },
    select: { agenceId: true, statut: true, montantPaye: true, montantTotal: true },
  });
  if (c.statut === STATUT_COMMANDE.CANCELLED) throw new BadRequestException('Commande annulée : aucun mouvement de caisse possible');

  const paye = Number(c.montantPaye);
  const total = Number(c.montantTotal);
  const estPaiement = m.type === TYPE_PAIEMENT.PAIEMENT;
  if (estPaiement && montant > arrondir(total - paye)) {
    throw new BadRequestException(
      total - paye <= 0
        ? 'Cette commande est déjà entièrement payée'
        : `Le montant dépasse le reste à payer (${formatMontant(arrondir(total - paye))})`,
    );
  }
  if (!estPaiement && montant > paye) {
    throw new BadRequestException(`Le remboursement dépasse le montant payé (${formatMontant(paye)})`);
  }

  let montantRecu: number | null = null;
  if (m.montantRecu != null && estPaiement) {
    if (m.moyen !== MOYEN_PAIEMENT.ESPECES) throw new BadRequestException('Le montant reçu ne concerne que les espèces');
    montantRecu = arrondir(m.montantRecu);
    if (montantRecu < montant) throw new BadRequestException(`Montant reçu insuffisant : il manque ${formatMontant(arrondir(montant - montantRecu))}`);
  }

  const nouveauPaye = arrondir(estPaiement ? paye + montant : paye - montant);
  const maj = await tx.commande.updateMany({
    where: { id: m.commandeId, montantPaye: c.montantPaye },
    data: { montantPaye: nouveauPaye, solde: arrondir(total - nouveauPaye) },
  });
  if (maj.count === 0) {
    throw new ConflictException('Cette commande vient d’être encaissée depuis un autre poste. Rechargez puis vérifiez le solde.');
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

/** Totaux d'une session : par moyen, et espèces attendues dans le tiroir. */
export function totauxSession(
  fondDeCaisse: number,
  mouvements: { type: string; moyen: string; montant: Prisma.Decimal | number; statut: string }[],
) {
  const parMoyen: Record<string, { encaisse: number; rembourse: number; net: number; nombre: number }> = {};
  for (const moyen of Object.values(MOYEN_PAIEMENT)) parMoyen[moyen] = { encaisse: 0, rembourse: 0, net: 0, nombre: 0 };
  for (const mv of mouvements) {
    if (mv.statut !== 'CONFIRME') continue;
    const ligne = parMoyen[mv.moyen] ?? (parMoyen[mv.moyen] = { encaisse: 0, rembourse: 0, net: 0, nombre: 0 });
    const montant = Number(mv.montant);
    if (mv.type === TYPE_PAIEMENT.REMBOURSEMENT) ligne.rembourse = arrondir(ligne.rembourse + montant);
    else ligne.encaisse = arrondir(ligne.encaisse + montant);
    ligne.net = arrondir(ligne.encaisse - ligne.rembourse);
    ligne.nombre += 1;
  }
  const totalEncaisse = arrondir(Object.values(parMoyen).reduce((s, l) => s + l.encaisse, 0));
  const totalRembourse = arrondir(Object.values(parMoyen).reduce((s, l) => s + l.rembourse, 0));
  return {
    parMoyen,
    totalEncaisse,
    totalRembourse,
    totalNet: arrondir(totalEncaisse - totalRembourse),
    especesAttendues: arrondir(fondDeCaisse + parMoyen[MOYEN_PAIEMENT.ESPECES].net),
  };
}
