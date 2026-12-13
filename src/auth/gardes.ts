/**
 * =============================================================================
 * PROTECTIONS APPLIQUÉES À TOUTES LES ROUTES (dans cet ordre)
 * =============================================================================
 * 1. JwtAuthGuard        : connexion obligatoire (sauf routes @Public()).
 * 2. PermissionsGuard    : vérifie les permissions demandées par @Permissions().
 * 3. PressingActifGuard  : un pressing SUSPENDU (ou à l'abonnement expiré) peut
 *                          encore consulter ses données, mais ne peut plus
 *                          créer ni modifier (cahier §5.10, test T15).
 * 4. CircuitGuard        : les routes @CircuitComplet() (atelier) sont
 *                          refusées aux pressings en circuit SIMPLE.
 * Elles sont activées globalement dans app.module.ts.
 * =============================================================================
 */
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { PrismaService } from '../prisma/prisma.service';
import { MODE_CIRCUIT, STATUT_ABONNEMENT, STATUT_PRESSING } from '../common/constantes';
import { CLE_AUTORISE_SI_SUSPENDU, CLE_CIRCUIT_COMPLET, CLE_PERMISSIONS, CLE_PUBLIC, CLE_UNE_DES_PERMISSIONS } from './decorateurs';
import { UtilisateurConnecte } from './utilisateur-connecte';
import { abonnementsActifs } from '../common/abonnement';

const lireEtiquette = <T>(reflector: Reflector, cle: string, context: ExecutionContext) =>
  reflector.getAllAndOverride<T>(cle, [context.getHandler(), context.getClass()]);

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    if (lireEtiquette<boolean>(this.reflector, CLE_PUBLIC, context)) return true;
    return super.canActivate(context);
  }
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requises = lireEtiquette<string[]>(this.reflector, CLE_PERMISSIONS, context) ?? [];
    const auMoinsUne = lireEtiquette<string[]>(this.reflector, CLE_UNE_DES_PERMISSIONS, context) ?? [];
    if (requises.length === 0 && auMoinsUne.length === 0) return true;

    const utilisateur: UtilisateurConnecte | undefined = context.switchToHttp().getRequest().user;
    const possede = (p: string) => !!utilisateur?.permissions.includes(p);
    if (utilisateur && requises.every(possede) && (auMoinsUne.length === 0 || auMoinsUne.some(possede))) return true;

    throw new ForbiddenException("Accès refusé : votre profil n'a pas les droits nécessaires.");
  }
}

@Injectable()
export class PressingActifGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requete = context.switchToHttp().getRequest();
    // Les lectures restent toujours possibles
    if (['GET', 'HEAD', 'OPTIONS'].includes(requete.method)) return true;
    if (lireEtiquette<boolean>(this.reflector, CLE_PUBLIC, context)) return true;
    if (lireEtiquette<boolean>(this.reflector, CLE_AUTORISE_SI_SUSPENDU, context)) return true;

    const utilisateur: UtilisateurConnecte | undefined = requete.user;
    if (!utilisateur?.pressing) return true; // administrateur de la plateforme

    if (utilisateur.pressing.statut !== STATUT_PRESSING.ACTIF) {
      throw new ForbiddenException(
        'Votre pressing est suspendu : consultation uniquement. Contactez le support pour réactiver votre abonnement.',
      );
    }

    // Abonnement (si la gestion des abonnements est activée) : un abonnement
    // actif dont la date de fin n'est pas dépassée
    if (!abonnementsActifs()) return true;
    const maintenant = new Date();
    const abonnementValide = await this.prisma.abonnement.findFirst({
      where: {
        pressingId: utilisateur.pressing.id,
        statut: STATUT_ABONNEMENT.ACTIF,
        debutLe: { lte: maintenant },
        OR: [{ finLe: null }, { finLe: { gte: maintenant } }],
      },
      select: { id: true },
    });
    if (!abonnementValide) {
      throw new ForbiddenException(
        "L'abonnement de votre pressing a expiré : consultation uniquement. Contactez le support pour le renouveler.",
      );
    }
    return true;
  }
}

@Injectable()
export class CircuitGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (!lireEtiquette<boolean>(this.reflector, CLE_CIRCUIT_COMPLET, context)) return true;
    const utilisateur: UtilisateurConnecte | undefined = context.switchToHttp().getRequest().user;
    if (utilisateur?.pressing?.modeCircuit === MODE_CIRCUIT.SIMPLE) {
      throw new ForbiddenException("Fonction non disponible : votre pressing est en circuit simple (dépôt → retrait).");
    }
    return true;
  }
}
