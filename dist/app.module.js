"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const prisma_module_1 = require("./prisma/prisma.module");
const audit_service_1 = require("./audit/audit.service");
const auth_module_1 = require("./auth/auth.module");
const gardes_1 = require("./auth/gardes");
const reponse_1 = require("./common/reponse");
const agences_module_1 = require("./agences/agences.module");
const utilisateurs_module_1 = require("./utilisateurs/utilisateurs.module");
const roles_module_1 = require("./roles/roles.module");
const mon_pressing_module_1 = require("./mon-pressing/mon-pressing.module");
const pressings_module_1 = require("./pressings/pressings.module");
const formules_module_1 = require("./formules/formules.module");
const tableau_de_bord_module_1 = require("./tableau-de-bord/tableau-de-bord.module");
const catalogue_module_1 = require("./catalogue/catalogue.module");
const clients_module_1 = require("./clients/clients.module");
const commandes_module_1 = require("./commandes/commandes.module");
const vetements_module_1 = require("./vetements/vetements.module");
const caisse_module_1 = require("./caisse/caisse.module");
const retraits_module_1 = require("./retraits/retraits.module");
const photos_module_1 = require("./photos/photos.module");
const reclamations_module_1 = require("./reclamations/reclamations.module");
const rapports_module_1 = require("./rapports/rapports.module");
const profil_module_1 = require("./profil/profil.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            prisma_module_1.PrismaModule,
            audit_service_1.AuditModule,
            auth_module_1.AuthModule,
            pressings_module_1.PressingsModule,
            formules_module_1.FormulesModule,
            mon_pressing_module_1.MonPressingModule,
            agences_module_1.AgencesModule,
            utilisateurs_module_1.UtilisateursModule,
            roles_module_1.RolesModule,
            tableau_de_bord_module_1.TableauDeBordModule,
            catalogue_module_1.CatalogueModule,
            clients_module_1.ClientsModule,
            commandes_module_1.CommandesModule,
            vetements_module_1.VetementsModule,
            caisse_module_1.CaisseModule,
            retraits_module_1.RetraitsModule,
            photos_module_1.PhotosModule,
            reclamations_module_1.ReclamationsModule,
            rapports_module_1.RapportsModule,
            profil_module_1.ProfilModule,
        ],
        providers: [
            { provide: core_1.APP_GUARD, useClass: gardes_1.JwtAuthGuard },
            { provide: core_1.APP_GUARD, useClass: gardes_1.PermissionsGuard },
            { provide: core_1.APP_GUARD, useClass: gardes_1.PressingActifGuard },
            { provide: core_1.APP_GUARD, useClass: gardes_1.CircuitGuard },
            { provide: core_1.APP_INTERCEPTOR, useClass: reponse_1.FormatReponseInterceptor },
            { provide: core_1.APP_FILTER, useClass: reponse_1.FiltreErreurs },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map