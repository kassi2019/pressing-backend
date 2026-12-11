/**
 * =============================================================================
 * RÔLES ET PERMISSIONS — /api/roles
 * =============================================================================
 *   GET /roles              rôles utilisables par le pressing (standards + propres)
 *                           avec leurs permissions
 *   GET /roles/permissions  catalogue de toutes les permissions
 * =============================================================================
 */
import { Controller, Get, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSIONS } from '../common/permissions';
import { Permissions, UtilisateurCourant } from '../auth/decorateurs';
import { exigerPressing, UtilisateurConnecte } from '../auth/utilisateur-connecte';

@Controller('roles')
@Permissions(PERMISSIONS.UTILISATEURS_GERER.code)
export class RolesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async lister(@UtilisateurCourant() u: UtilisateurConnecte) {
    const pressingId = exigerPressing(u);
    const roles = await this.prisma.role.findMany({
      where: { OR: [{ pressingId: null }, { pressingId }] },
      include: { rolesPermissions: { include: { permission: true } } },
      orderBy: { creeLe: 'asc' },
    });
    return roles.map(({ rolesPermissions, ...role }) => ({
      ...role,
      permissions: rolesPermissions.map((rp) => rp.permission.code),
    }));
  }

  @Get('permissions')
  catalogue() {
    return this.prisma.permission.findMany({
      where: { NOT: { module: 'plateforme' } },
      orderBy: [{ module: 'asc' }, { code: 'asc' }],
    });
  }
}

@Module({ controllers: [RolesController] })
export class RolesModule {}
