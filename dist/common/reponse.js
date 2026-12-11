"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FiltreErreurs = exports.FormatReponseInterceptor = exports.ReponseAvecMessage = void 0;
exports.avecMessage = avecMessage;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const rxjs_1 = require("rxjs");
class ReponseAvecMessage {
    constructor(data, message) {
        this.data = data;
        this.message = message;
    }
}
exports.ReponseAvecMessage = ReponseAvecMessage;
function avecMessage(data, message) {
    return new ReponseAvecMessage(data, message);
}
let FormatReponseInterceptor = class FormatReponseInterceptor {
    intercept(_context, suite) {
        return suite.handle().pipe((0, rxjs_1.map)((resultat) => resultat instanceof common_1.StreamableFile
            ? resultat
            : resultat instanceof ReponseAvecMessage
                ? { success: true, data: resultat.data, message: resultat.message }
                : { success: true, data: resultat ?? null }));
    }
};
exports.FormatReponseInterceptor = FormatReponseInterceptor;
exports.FormatReponseInterceptor = FormatReponseInterceptor = __decorate([
    (0, common_1.Injectable)()
], FormatReponseInterceptor);
let FiltreErreurs = class FiltreErreurs {
    constructor() {
        this.logger = new common_1.Logger('Erreurs');
    }
    catch(erreur, hote) {
        const reponse = hote.switchToHttp().getResponse();
        let statut = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'Erreur interne du serveur. Réessayez ou contactez le support.';
        let donnees;
        if (erreur instanceof common_1.HttpException) {
            statut = erreur.getStatus();
            const corps = erreur.getResponse();
            message = typeof corps === 'string' ? corps : (corps.message ?? erreur.message);
            if (typeof corps === 'object')
                donnees = corps.donnees;
        }
        else if (erreur instanceof client_1.Prisma.PrismaClientKnownRequestError && erreur.code === 'P2002') {
            statut = common_1.HttpStatus.CONFLICT;
            message = 'Cette valeur existe déjà (doublon).';
        }
        else if (erreur instanceof client_1.Prisma.PrismaClientKnownRequestError && erreur.code === 'P2025') {
            statut = common_1.HttpStatus.NOT_FOUND;
            message = 'Élément introuvable.';
        }
        else {
            this.logger.error(erreur instanceof Error ? erreur.stack : String(erreur));
        }
        const texte = Array.isArray(message) ? message.join(' ; ') : message;
        reponse.status(statut).json({ success: false, statusCode: statut, message: texte, ...(donnees !== undefined ? { data: donnees } : {}) });
    }
};
exports.FiltreErreurs = FiltreErreurs;
exports.FiltreErreurs = FiltreErreurs = __decorate([
    (0, common_1.Catch)()
], FiltreErreurs);
//# sourceMappingURL=reponse.js.map