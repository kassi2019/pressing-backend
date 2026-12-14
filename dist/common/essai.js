"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CODE_ESSAI_EXPIRE = void 0;
exports.essaiExpire = essaiExpire;
exports.erreurEssaiExpire = erreurEssaiExpire;
const common_1 = require("@nestjs/common");
exports.CODE_ESSAI_EXPIRE = 'ESSAI_EXPIRE';
function essaiExpire(pressing, maintenant = new Date()) {
    return !!pressing?.finEssaiLe && pressing.finEssaiLe < maintenant;
}
function erreurEssaiExpire() {
    return new common_1.UnauthorizedException({
        message: "La période d'essai de votre pressing est terminée. Contactez le support pour continuer à utiliser l'application.",
        donnees: { code: exports.CODE_ESSAI_EXPIRE },
    });
}
//# sourceMappingURL=essai.js.map