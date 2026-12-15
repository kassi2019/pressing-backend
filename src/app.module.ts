/**
 * =============================================================================
 * MODULE PRINCIPAL DE L'API
 * =============================================================================
 * Regroupe tous les modules et active les protections globales :
 *   connexion obligatoire → permissions → pressing actif (voir auth/gardes.ts),
 * ainsi que le format de réponse { success, data, message } (common/reponse.ts).
 *
 * ➜ Pour ajouter un module (ex. commandes) : créer src/commandes/commandes.module.ts
 *   puis l'ajouter dans "imports" ci-dessous.
 * =============================================================================
 */
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './audit/audit.service';
import { AuthModule } from './auth/auth.module';
import { CircuitGuard, JwtAuthGuard, PermissionsGuard, PressingActifGuard } from './auth/gardes';
import { FiltreErreurs, FormatReponseInterceptor } from './common/reponse';
import { AgencesModule } from './agences/agences.module';
import { UtilisateursModule } from './utilisateurs/utilisateurs.module';
import { RolesModule } from './roles/roles.module';
import { MonPressingModule } from './mon-pressing/mon-pressing.module';
import { PressingsModule } from './pressings/pressings.module';
import { FormulesModule } from './formules/formules.module';
import { TableauDeBordModule } from './tableau-de-bord/tableau-de-bord.module';
import { CatalogueModule } from './catalogue/catalogue.module';
import { ClientsModule } from './clients/clients.module';
import { CommandesModule } from './commandes/commandes.module';
import { VetementsModule } from './vetements/vetements.module';
import { CaisseModule } from './caisse/caisse.module';
import { RetraitsModule } from './retraits/retraits.module';
import { PhotosModule } from './photos/photos.module';
import { ReclamationsModule } from './reclamations/reclamations.module';
import { RapportsModule } from './rapports/rapports.module';
import { ProfilModule } from './profil/profil.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditModule,
    AuthModule,
    // --- Socle SaaS ---
    PressingsModule,
    FormulesModule,
    MonPressingModule,
    AgencesModule,
    UtilisateursModule,
    RolesModule,
    // --- Activité ---
    TableauDeBordModule,
    CatalogueModule,
    ClientsModule,
    CommandesModule,
    VetementsModule,
    CaisseModule,
    RetraitsModule,
    PhotosModule,
    ReclamationsModule,
    RapportsModule,
    ProfilModule,
  ],
  providers: [
    // L'ordre compte : connexion, puis permissions, puis pressing actif
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_GUARD, useClass: PressingActifGuard },
    { provide: APP_GUARD, useClass: CircuitGuard },
    { provide: APP_INTERCEPTOR, useClass: FormatReponseInterceptor },
    { provide: APP_FILTER, useClass: FiltreErreurs },
  ],
})
export class AppModule {}
