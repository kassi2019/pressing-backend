/**
 * =============================================================================
 * ÉTIQUETTES (décorateurs) À POSER SUR LES ROUTES
 * =============================================================================
 *   @Public()                      route accessible sans connexion (ex. login)
 *   @Permissions('agences.voir')   l'utilisateur doit avoir TOUTES ces permissions
 *   @AutoriseSiSuspendu()          écriture permise même si le pressing est suspendu
 *   @CircuitComplet()              route réservée au circuit COMPLET (atelier…)
 *   @UtilisateurCourant()          récupère l'utilisateur connecté dans la route
 *
 * Exemple :
 *     @Post()
 *     @Permissions('parametres.gerer')
 *     creer(@Body() dto: CreerAgenceDto, @UtilisateurCourant() u: UtilisateurConnecte) { ... }
 * =============================================================================
 */
import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { CodePermission } from '../common/permissions';
import type { UtilisateurConnecte } from './utilisateur-connecte';

export const CLE_PUBLIC = 'route_publique';
export const Public = () => SetMetadata(CLE_PUBLIC, true);

export const CLE_PERMISSIONS = 'permissions_requises';
export const Permissions = (...permissions: CodePermission[]) => SetMetadata(CLE_PERMISSIONS, permissions);

/** L'utilisateur doit avoir AU MOINS UNE des permissions indiquées. */
export const CLE_UNE_DES_PERMISSIONS = 'une_des_permissions';
export const UneDesPermissions = (...permissions: CodePermission[]) => SetMetadata(CLE_UNE_DES_PERMISSIONS, permissions);

export const CLE_AUTORISE_SI_SUSPENDU = 'autorise_si_suspendu';
export const AutoriseSiSuspendu = () => SetMetadata(CLE_AUTORISE_SI_SUSPENDU, true);

/** Route réservée aux pressings en circuit COMPLET (refusée en circuit SIMPLE). */
export const CLE_CIRCUIT_COMPLET = 'circuit_complet';
export const CircuitComplet = () => SetMetadata(CLE_CIRCUIT_COMPLET, true);

export const UtilisateurCourant = createParamDecorator(
  (_donnees: unknown, context: ExecutionContext): UtilisateurConnecte => context.switchToHttp().getRequest().user,
);
