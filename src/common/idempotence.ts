/**
 * =============================================================================
 * IDEMPOTENCE DES OPÉRATIONS FINANCIÈRES (cahier §11.1, critère §14.1)
 * =============================================================================
 * « Aucune commande ni aucun paiement ne peut être dupliqué par double clic ou
 * répétition réseau. » L'écran envoie un en-tête Idempotency-Key, le même tant
 * que l'opération n'a pas abouti. La clé est réservée DANS la transaction de
 * l'opération : si la même clé revient, on renvoie le résultat déjà créé au
 * lieu de recommencer.
 * =============================================================================
 */
import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** Contrôle le format de la clé (facultative). */
export function cleIdempotenceValide(cle?: string) {
  if (!cle) return null;
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(cle)) throw new BadRequestException("Clé d'idempotence invalide");
  return cle;
}

/**
 * Exécute « action » une seule fois par clé. Renvoie l'identifiant de l'objet
 * créé et « deja » = true si la clé avait déjà servi.
 */
export async function executerUneFois(
  prisma: PrismaService,
  pressingId: number,
  cleBrute: string | undefined,
  portee: string,
  action: (tx: Prisma.TransactionClient) => Promise<number>,
): Promise<{ id: number; deja: boolean }> {
  const cle = cleIdempotenceValide(cleBrute);
  const dejaTraitee = async () => {
    if (!cle) return null;
    const d = await prisma.cleIdempotence.findUnique({ where: { pressingId_cle: { pressingId, cle } } });
    if (d && d.portee !== portee) throw new BadRequestException("Clé d'idempotence déjà utilisée pour une autre opération");
    return d;
  };

  const avant = await dejaTraitee();
  if (avant?.resultatId) return { id: Number(avant.resultatId), deja: true };

  try {
    const id = await prisma.$transaction(
      async (tx) => {
        if (cle) await tx.cleIdempotence.create({ data: { pressingId, cle, portee } });
        const resultat = await action(tx);
        if (cle) {
          await tx.cleIdempotence.update({ where: { pressingId_cle: { pressingId, cle } }, data: { resultatId: String(resultat) } });
        }
        return resultat;
      },
      { timeout: 20_000 },
    );
    return { id, deja: false };
  } catch (erreur) {
    if (cle && erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === 'P2002') {
      const d = await dejaTraitee();
      if (d?.resultatId) return { id: Number(d.resultatId), deja: true };
      throw new ConflictException('Cette opération est déjà en cours d’enregistrement. Patientez puis actualisez.');
    }
    throw erreur;
  }
}
