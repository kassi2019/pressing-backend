/**
 * =============================================================================
 * FORMAT DES RÉPONSES DE L'API (cahier §11.1)
 * =============================================================================
 * Toutes les réponses ont la forme :
 *     { "success": true,  "data": { ... }, "message": "Commande créée" }
 *     { "success": false, "message": "Accès refusé", "statusCode": 403 }
 *   Une erreur peut joindre des données : throw new ConflictException({ message, donnees })
 *
 * - FormatReponseInterceptor enveloppe automatiquement ce que renvoie un
 *   contrôleur dans { success: true, data }.
 * - Pour ajouter un message, le contrôleur renvoie avecMessage(data, '...').
 * - FiltreErreurs transforme toutes les erreurs en { success: false, message }.
 * =============================================================================
 */
import {
  ArgumentsHost,
  CallHandler,
  Catch,
  ExceptionFilter,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import { map, Observable } from 'rxjs';

/** Réponse avec message à afficher à l'utilisateur. */
export class ReponseAvecMessage<T> {
  constructor(
    public readonly data: T,
    public readonly message: string,
  ) {}
}

/** Ex. : return avecMessage(commande, 'Commande créée'); */
export function avecMessage<T>(data: T, message: string) {
  return new ReponseAvecMessage(data, message);
}

@Injectable()
export class FormatReponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, suite: CallHandler): Observable<unknown> {
    return suite.handle().pipe(
      map((resultat) =>
        // Fichier (photo…) : renvoyé tel quel, sans enveloppe JSON
        resultat instanceof StreamableFile
          ? resultat
          : resultat instanceof ReponseAvecMessage
          ? { success: true, data: resultat.data, message: resultat.message }
          : { success: true, data: resultat ?? null },
      ),
    );
  }
}

@Catch()
export class FiltreErreurs implements ExceptionFilter {
  private readonly logger = new Logger('Erreurs');

  catch(erreur: unknown, hote: ArgumentsHost) {
    const reponse = hote.switchToHttp().getResponse<Response>();
    let statut = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Erreur interne du serveur. Réessayez ou contactez le support.';
    /** Données utiles à l'écran (ex. le client existant lors d'un doublon) */
    let donnees: unknown;

    if (erreur instanceof HttpException) {
      statut = erreur.getStatus();
      const corps = erreur.getResponse();
      message = typeof corps === 'string' ? corps : ((corps as { message?: string | string[] }).message ?? erreur.message);
      if (typeof corps === 'object') donnees = (corps as { donnees?: unknown }).donnees;
    } else if (erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === 'P2002') {
      // Violation d'unicité (ex. code d'agence déjà utilisé)
      statut = HttpStatus.CONFLICT;
      message = 'Cette valeur existe déjà (doublon).';
    } else if (erreur instanceof Prisma.PrismaClientKnownRequestError && erreur.code === 'P2025') {
      statut = HttpStatus.NOT_FOUND;
      message = 'Élément introuvable.';
    } else {
      // Erreur imprévue : détail dans la console du serveur seulement
      this.logger.error(erreur instanceof Error ? erreur.stack : String(erreur));
    }

    // Les erreurs de validation (class-validator) sont une liste : on les joint
    const texte = Array.isArray(message) ? message.join(' ; ') : message;
    reponse.status(statut).json({ success: false, statusCode: statut, message: texte, ...(donnees !== undefined ? { data: donnees } : {}) });
  }
}
