/**
 * =============================================================================
 * UTILISATEUR CONNECTÉ ("contexte" de chaque requête)
 * =============================================================================
 * À chaque requête, le jeton de connexion est vérifié puis l'utilisateur est
 * relu en base (jwt.strategy.ts) : un compte désactivé ou un droit retiré
 * s'applique immédiatement, sans attendre l'expiration du jeton.
 *
 * Ce contexte donne notamment :
 *   - pressingId : le pressing de l'utilisateur (TenantContext du cahier §8.5).
 *     C'est la SEULE source du pressing pour filtrer les données ;
 *   - agenceIds  : les agences auxquelles il a accès ;
 *   - permissions: la liste des permissions de ses rôles (+ celles des menus
 *                  qui lui sont affectés, voir common/menus.ts), moins celles
 *                  des fonctionnalités hors forfait (common/fonctionnalites.ts) ;
 *   - menus      : menus affectés (null = menus selon ses rôles).
 * =============================================================================
 */
import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSIONS_ADMIN_PLATEFORME, ROLE_TOUTES_AGENCES } from '../common/permissions';
import { abonnementEnCours, abonnementsActifs } from '../common/abonnement';
import { lireFonctionnalites, permissionsHorsForfait } from '../common/fonctionnalites';
import { permissionsDesMenus } from '../common/menus';

export interface UtilisateurConnecte {
  id: number;
  matricule: string;
  nom: string;
  prenoms: string | null;
  email: string | null;
  telephone: string | null;
  estAdminPlateforme: boolean;
  doitChangerMdp: boolean;
  actif: boolean;
  /** null pour un administrateur de la plateforme */
  pressingId: number | null;
  pressing: {
    id: number;
    code: string;
    nom: string;
    statut: string;
    logoUrl: string | null;
    modeCircuit: string;
    /** Imprimante des reçus : THERMIQUE | A4 (choisie par l'administrateur) */
    typeImprimante: string;
    /** Fin de la période d'essai (null = pas en essai), voir common/essai.ts */
    finEssaiLe: Date | null;
  } | null;
  roles: { code: string; libelle: string }[];
  permissions: string[];
  /** Menus affectés à l'utilisateur ; null = menus selon ses rôles */
  menus: string[] | null;
  /** Photo de profil présente ; photoVersion change à chaque modification (cache) */
  aPhoto: boolean;
  photoVersion: number | null;
  /** Agences autorisées (toutes pour un gérant) */
  agences: { id: number; code: string; nom: string }[];
  agenceIds: number[];
  /** Gestion des abonnements activée sur la plateforme (sinon : écrans masqués) */
  abonnementsActifs: boolean;
  /**
   * Fonctionnalités optionnelles incluses dans le forfait en cours
   * (common/fonctionnalites.ts) ; null = pas de restriction (abonnements en
   * veille, administrateur de la plateforme ou aucun abonnement en cours).
   */
  fonctionnalites: string[] | null;
}

/** Relit en base l'utilisateur, ses rôles, permissions et agences. */
export async function chargerUtilisateurConnecte(
  prisma: PrismaService,
  utilisateurId: number,
): Promise<UtilisateurConnecte | null> {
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
  if (!u) return null;

  const roles = u.utilisateursRoles.map((ur) => ur.role);
  const permissions = new Set<string>();
  for (const role of roles) {
    for (const rp of role.rolesPermissions) permissions.add(rp.permission.code);
  }
  const menus = u.utilisateursMenus.length ? u.utilisateursMenus.map((m) => m.menuCode) : null;
  if (menus) permissionsDesMenus(menus).forEach((p) => permissions.add(p));
  if (u.estAdminPlateforme) PERMISSIONS_ADMIN_PLATEFORME.forEach((p) => permissions.add(p));

  // Forfait : les permissions des fonctionnalités non incluses sont retirées,
  // même si un rôle ou un menu affecté les donne (common/fonctionnalites.ts)
  let fonctionnalites: string[] | null = null;
  if (u.pressingId && abonnementsActifs()) {
    const abonnement = await abonnementEnCours(prisma, u.pressingId);
    if (abonnement) {
      fonctionnalites = lireFonctionnalites(abonnement.fonctionnalites);
      permissionsHorsForfait(fonctionnalites).forEach((p) => permissions.delete(p));
    }
  }

  // Agences : toutes celles du pressing pour un gérant, sinon celles affectées
  let agences: { id: number; code: string; nom: string }[] = [];
  if (u.pressingId) {
    if (roles.some((r) => r.code === ROLE_TOUTES_AGENCES)) {
      agences = await prisma.agence.findMany({
        where: { pressingId: u.pressingId, actif: true },
        select: { id: true, code: true, nom: true },
        orderBy: { nom: 'asc' },
      });
    } else {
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
    abonnementsActifs: abonnementsActifs(),
    fonctionnalites,
  };
}

/**
 * Renvoie le pressing de l'utilisateur, ou refuse l'accès s'il n'en a pas
 * (cas d'un administrateur de la plateforme sur une route d'un pressing).
 * À utiliser au début de chaque service métier :
 *     const pressingId = exigerPressing(utilisateur);
 */
export function exigerPressing(utilisateur: UtilisateurConnecte): number {
  if (!utilisateur.pressingId) {
    throw new ForbiddenException("Cette fonction est réservée au personnel d'un pressing.");
  }
  return utilisateur.pressingId;
}

/** Vérifie que l'utilisateur a accès à l'agence demandée. */
export function verifierAccesAgence(utilisateur: UtilisateurConnecte, agenceId: number): void {
  if (!utilisateur.agenceIds.includes(agenceId)) {
    throw new ForbiddenException("Vous n'avez pas accès à cette agence.");
  }
}
