/**
 * =============================================================================
 * PÉRIODE D'ESSAI D'UN PRESSING
 * =============================================================================
 * Choisie par l'administrateur de la plateforme à la création du pressing
 * (colonne pressings.fin_essai_le ; null = pas en essai).
 *
 * Passée la date de fin, plus aucun utilisateur du pressing ne peut se
 * connecter ni garder sa session : le contrôle est fait à la connexion, au
 * renouvellement de session et à chaque requête (jwt.strategy.ts). Les données
 * sont conservées : prolonger l'essai ou passer le pressing en client suffit
 * à rouvrir l'accès. Aucune tâche planifiée n'est nécessaire.
 *
 * Indépendant de la gestion des abonnements (ABONNEMENTS_ACTIFS).
 * =============================================================================
 */
import { UnauthorizedException } from '@nestjs/common';

/** Code renvoyé au frontend pour afficher le bon message sur l'écran de connexion. */
export const CODE_ESSAI_EXPIRE = 'ESSAI_EXPIRE';

/** Vrai si le pressing est en essai et que la date de fin est dépassée. */
export function essaiExpire(pressing: { finEssaiLe: Date | null } | null | undefined, maintenant = new Date()): boolean {
  return !!pressing?.finEssaiLe && pressing.finEssaiLe < maintenant;
}

/** Erreur 401 : le frontend renvoie vers la connexion avec un message dédié. */
export function erreurEssaiExpire() {
  return new UnauthorizedException({
    message: "La période d'essai de votre pressing est terminée. Contactez le support pour continuer à utiliser l'application.",
    donnees: { code: CODE_ESSAI_EXPIRE },
  });
}
