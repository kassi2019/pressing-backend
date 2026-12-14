/**
 * =============================================================================
 * VÉRIFICATION DU JETON DE CONNEXION (JWT)
 * =============================================================================
 * Le frontend envoie le jeton dans l'en-tête "Authorization: Bearer <jeton>".
 * Ce fichier vérifie la signature et l'expiration du jeton (15 min par défaut),
 * puis relit l'utilisateur en base et le place dans "request.user".
 * =============================================================================
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { STATUT_PRESSING } from '../common/constantes';
import { erreurEssaiExpire, essaiExpire } from '../common/essai';
import { chargerUtilisateurConnecte, UtilisateurConnecte } from './utilisateur-connecte';

/** Contenu du jeton d'accès. */
export interface ContenuJeton {
  /** identifiant de l'utilisateur ("sub" = nom standard JWT) */
  sub: number;
  matricule: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(contenu: ContenuJeton): Promise<UtilisateurConnecte> {
    const utilisateur = await chargerUtilisateurConnecte(this.prisma, contenu.sub);
    if (!utilisateur || !utilisateur.actif) {
      throw new UnauthorizedException('Compte inexistant ou désactivé');
    }
    if (utilisateur.pressing?.statut === STATUT_PRESSING.FERME) {
      throw new UnauthorizedException('Ce pressing est fermé.');
    }
    // Période d'essai terminée : la session est coupée immédiatement
    if (essaiExpire(utilisateur.pressing)) throw erreurEssaiExpire();
    return utilisateur;
  }
}
