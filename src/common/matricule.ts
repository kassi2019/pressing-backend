/**
 * =============================================================================
 * GÉNÉRATION DES MATRICULES (identifiant de connexion du personnel)
 * =============================================================================
 * Format : CODEPRESSING-NNNN, ex. PSC-0001, PSC-0002...
 *          ADM-NNNN pour les administrateurs de la plateforme.
 *
 * Le code du pressing rend le matricule unique sur toute la plateforme, et le
 * compteur (pressings.dernier_matricule) est incrémenté dans la même
 * transaction que la création de l'utilisateur : deux créations simultanées
 * ne peuvent pas obtenir le même numéro.
 * =============================================================================
 */
import { Prisma } from '@prisma/client';
import { PREFIXE_MATRICULE_ADMIN } from './constantes';

type Transaction = Prisma.TransactionClient;

const formater = (prefixe: string, numero: number) => `${prefixe}-${String(numero).padStart(4, '0')}`;

/** Prochain matricule d'un pressing (à appeler DANS une transaction). */
export async function prochainMatricule(tx: Transaction, pressingId: number): Promise<string> {
  const pressing = await tx.pressing.update({
    where: { id: pressingId },
    data: { dernierMatricule: { increment: 1 } },
    select: { code: true, dernierMatricule: true },
  });
  return formater(pressing.code, pressing.dernierMatricule);
}

/** Prochain matricule d'administrateur de la plateforme (ADM-0001...). */
export async function prochainMatriculeAdmin(tx: Transaction): Promise<string> {
  const dernier = await tx.utilisateur.findFirst({
    where: { matricule: { startsWith: `${PREFIXE_MATRICULE_ADMIN}-` } },
    orderBy: { matricule: 'desc' },
    select: { matricule: true },
  });
  const numero = dernier ? Number(dernier.matricule.split('-')[1]) + 1 : 1;
  return formater(PREFIXE_MATRICULE_ADMIN, numero);
}

/** Normalise une saisie de matricule : majuscules, sans espaces. */
export const normaliserMatricule = (saisie: string) => saisie.trim().toUpperCase().replace(/\s+/g, '');
