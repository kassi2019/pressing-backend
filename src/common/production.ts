/**
 * =============================================================================
 * CIRCUIT DE PRODUCTION D'UN VÊTEMENT (cahier §4.3 et §5.6)
 * =============================================================================
 * Chaque vêtement suit le circuit de sa prestation (copié à la réception) :
 *     Réceptionné → [étapes de la prestation] → Prêt
 * ex. lavage + repassage : RECEIVED → SORTING → QUEUED → CLEANING → DRYING
 *                          → IRONING → QUALITY_CHECK → PACKAGING → READY
 *
 * Règles des changements de statut :
 *   - avancer : vers n'importe quelle étape suivante du circuit ;
 *   - revenir en arrière (reprise après contrôle qualité…) : commentaire obligatoire ;
 *   - bloquer (ON_HOLD, incident) : motif obligatoire, depuis toute étape ;
 *   - débloquer : retour à une étape du circuit ;
 *   - un vêtement remis (DELIVERED) ou annulé ne change plus ici
 *     (la remise se fait au retrait, écran E09).
 * Le statut de la commande est recalculé après chaque changement.
 * =============================================================================
 */
import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { STATUT_COMMANDE, STATUT_VETEMENT, STATUTS_EN_PRODUCTION } from './constantes';

/** Statuts qui ne changent plus depuis l'atelier. */
export const STATUTS_FINAUX: string[] = [STATUT_VETEMENT.DELIVERED, STATUT_VETEMENT.CANCELLED];

/** Étapes ordonnées du vêtement : RECEIVED, étapes de la prestation, READY. */
export function etapesDuCircuit(circuit: string | null): string[] {
  const etapes = circuit
    ? STATUTS_EN_PRODUCTION.filter((e) => circuit.split(',').includes(e))
    : [...STATUTS_EN_PRODUCTION];
  return [STATUT_VETEMENT.RECEIVED, ...etapes, STATUT_VETEMENT.READY];
}

/** Étape suivante dans le circuit (null si déjà prêt ou hors circuit). */
export function etapeSuivante(circuit: string | null, statut: string): string | null {
  const etapes = etapesDuCircuit(circuit);
  const i = etapes.indexOf(statut);
  return i >= 0 && i < etapes.length - 1 ? etapes[i + 1] : null;
}

export interface ChangementDemande {
  nouveauStatut: string;
  commentaire?: string;
}

/**
 * Vérifie un changement de statut et renvoie s'il s'agit d'un retour en
 * arrière. Lève une erreur claire si le changement n'est pas permis.
 */
export function verifierChangement(
  vetement: { statut: string; circuit: string | null },
  demande: ChangementDemande,
): { retourArriere: boolean } {
  const { statut } = vetement;
  const { nouveauStatut } = demande;
  const commentaire = demande.commentaire?.trim();
  if (STATUTS_FINAUX.includes(statut)) {
    throw new BadRequestException(statut === STATUT_VETEMENT.DELIVERED ? 'Ce vêtement a déjà été remis au client' : 'Ce vêtement est annulé');
  }
  if (nouveauStatut === statut) throw new BadRequestException('Le vêtement est déjà à cette étape');
  if (nouveauStatut === STATUT_VETEMENT.DELIVERED) throw new BadRequestException('La remise au client se fait depuis l’écran Retraits');
  if (nouveauStatut === STATUT_VETEMENT.CANCELLED) throw new BadRequestException('L’annulation se fait depuis la commande');

  if (nouveauStatut === STATUT_VETEMENT.ON_HOLD) {
    if (!commentaire) throw new BadRequestException('Indiquez le motif du blocage');
    return { retourArriere: false };
  }

  const etapes = etapesDuCircuit(vetement.circuit);
  const cible = etapes.indexOf(nouveauStatut);
  if (cible < 0) throw new BadRequestException('Cette étape ne fait pas partie du circuit de ce vêtement');

  if (statut === STATUT_VETEMENT.ON_HOLD) return { retourArriere: false }; // déblocage
  const actuel = etapes.indexOf(statut);
  const retourArriere = cible < actuel;
  if (retourArriere && !commentaire) throw new BadRequestException('Indiquez la raison du retour à une étape précédente');
  return { retourArriere };
}

/**
 * Recalcule le statut d'une commande à partir de ses vêtements (hors annulés) :
 *   tous remis → DELIVERED ; certains remis → PARTIALLY_DELIVERED ;
 *   tous prêts → READY ; au moins un entré en production → IN_PROGRESS ;
 *   sinon RECEIVED. Une commande annulée n'est pas modifiée.
 */
export async function recalculerStatutCommande(tx: Prisma.TransactionClient, commandeId: number) {
  const commande = await tx.commande.findUniqueOrThrow({
    where: { id: commandeId },
    select: { statut: true, vetements: { select: { statut: true } } },
  });
  if (commande.statut === STATUT_COMMANDE.CANCELLED) return commande.statut;
  const statuts = commande.vetements.map((v) => v.statut).filter((s) => s !== STATUT_VETEMENT.CANCELLED);
  if (statuts.length === 0) return commande.statut;

  let nouveau: string;
  const remis = statuts.filter((s) => s === STATUT_VETEMENT.DELIVERED).length;
  if (remis === statuts.length) nouveau = STATUT_COMMANDE.DELIVERED;
  else if (remis > 0) nouveau = STATUT_COMMANDE.PARTIALLY_DELIVERED;
  else if (statuts.every((s) => s === STATUT_VETEMENT.READY)) nouveau = STATUT_COMMANDE.READY;
  else if (statuts.some((s) => s !== STATUT_VETEMENT.RECEIVED)) nouveau = STATUT_COMMANDE.IN_PROGRESS;
  else nouveau = STATUT_COMMANDE.RECEIVED;

  if (nouveau !== commande.statut) {
    await tx.commande.update({ where: { id: commandeId }, data: { statut: nouveau } });
  }
  return nouveau;
}
