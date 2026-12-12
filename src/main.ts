/**
 * =============================================================================
 * POINT D'ENTRÉE DE L'API — PRESSING SMART CI
 * =============================================================================
 * Lancement en développement : npm run start:dev  → http://localhost:3010/api
 *
 *   1. crée l'application à partir du module principal (AppModule) ;
 *   2. préfixe toutes les routes par "/api" ;
 *   3. autorise le frontend à appeler l'API (CORS_ORIGIN du .env) ;
 *   4. valide automatiquement les données reçues (DTO) ;
 *   5. démarre le serveur sur le port PORT du .env.
 * =============================================================================
 */
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function demarrer() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Adresse IP réelle du client derrière Nginx (journal d'audit)
  app.set('trust proxy', 1);
  app.useBodyParser('json', { limit: '2mb' });

  app.setGlobalPrefix('api');

  const origines = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true;
  app.enableCors({ origin: origines });

  // whitelist : supprime les champs non déclarés ; forbidNonWhitelisted : les refuse ;
  // transform : convertit les types (ex. "12" → 12)
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  const port = Number(process.env.PORT || 3010);
  await app.listen(port, process.env.HOTE || '0.0.0.0');
  console.log(`API PRESSING SMART CI démarrée sur http://localhost:${port}/api`);
}

demarrer();
