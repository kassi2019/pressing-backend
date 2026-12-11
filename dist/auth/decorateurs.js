"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UtilisateurCourant = exports.AutoriseSiSuspendu = exports.CLE_AUTORISE_SI_SUSPENDU = exports.UneDesPermissions = exports.CLE_UNE_DES_PERMISSIONS = exports.Permissions = exports.CLE_PERMISSIONS = exports.Public = exports.CLE_PUBLIC = void 0;
const common_1 = require("@nestjs/common");
exports.CLE_PUBLIC = 'route_publique';
const Public = () => (0, common_1.SetMetadata)(exports.CLE_PUBLIC, true);
exports.Public = Public;
exports.CLE_PERMISSIONS = 'permissions_requises';
const Permissions = (...permissions) => (0, common_1.SetMetadata)(exports.CLE_PERMISSIONS, permissions);
exports.Permissions = Permissions;
exports.CLE_UNE_DES_PERMISSIONS = 'une_des_permissions';
const UneDesPermissions = (...permissions) => (0, common_1.SetMetadata)(exports.CLE_UNE_DES_PERMISSIONS, permissions);
exports.UneDesPermissions = UneDesPermissions;
exports.CLE_AUTORISE_SI_SUSPENDU = 'autorise_si_suspendu';
const AutoriseSiSuspendu = () => (0, common_1.SetMetadata)(exports.CLE_AUTORISE_SI_SUSPENDU, true);
exports.AutoriseSiSuspendu = AutoriseSiSuspendu;
exports.UtilisateurCourant = (0, common_1.createParamDecorator)((_donnees, context) => context.switchToHttp().getRequest().user);
//# sourceMappingURL=decorateurs.js.map