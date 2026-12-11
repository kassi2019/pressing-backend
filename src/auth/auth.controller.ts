/**
 * =============================================================================
 * ROUTES DE CONNEXION — /api/auth/...
 * =============================================================================
 *   POST /auth/connexion        matricule + mot de passe → jetons + profil
 *   POST /auth/renouveler       nouveau jeton d'accès (rotation)
 *   POST /auth/deconnexion      révoque la session
 *   GET  /auth/moi              profil, permissions et agences de l'utilisateur
 *   POST /auth/mot-de-passe     changer son mot de passe
 * =============================================================================
 */
import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { avecMessage } from '../common/reponse';
import { AuthService, InfosClient } from './auth.service';
import { ChangerMotDePasseDto, ConnexionDto, RenouvellementDto } from './auth.dto';
import { AutoriseSiSuspendu, Public, UtilisateurCourant } from './decorateurs';
import { UtilisateurConnecte } from './utilisateur-connecte';

const infosClient = (req: Request): InfosClient => ({
  adresseIp: req.ip,
  navigateur: req.headers['user-agent'],
});

@Controller('auth')
@AutoriseSiSuspendu() // se connecter / changer son mot de passe reste possible si suspendu
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @Post('connexion')
  @HttpCode(200)
  async connexion(@Body() dto: ConnexionDto, @Req() req: Request) {
    const { jetonAcces, jetonRenouvellement, utilisateur } = await this.auth.connecter(
      dto.matricule,
      dto.motDePasse,
      infosClient(req),
    );
    return avecMessage({ jetonAcces, jetonRenouvellement, utilisateur }, 'Connexion réussie');
  }

  @Public()
  @Post('renouveler')
  @HttpCode(200)
  async renouveler(@Body() dto: RenouvellementDto, @Req() req: Request) {
    const { jetonAcces, jetonRenouvellement, utilisateur } = await this.auth.renouveler(
      dto.jetonRenouvellement,
      infosClient(req),
    );
    return { jetonAcces, jetonRenouvellement, utilisateur };
  }

  @Post('deconnexion')
  @HttpCode(200)
  async deconnexion(
    @Body() dto: Partial<RenouvellementDto>,
    @UtilisateurCourant() utilisateur: UtilisateurConnecte,
    @Req() req: Request,
  ) {
    await this.auth.deconnecter(dto.jetonRenouvellement, utilisateur, infosClient(req));
    return avecMessage(null, 'Déconnexion effectuée');
  }

  @Get('moi')
  moi(@UtilisateurCourant() utilisateur: UtilisateurConnecte) {
    return utilisateur;
  }

  @Post('mot-de-passe')
  @HttpCode(200)
  async changerMotDePasse(
    @Body() dto: ChangerMotDePasseDto,
    @UtilisateurCourant() utilisateur: UtilisateurConnecte,
    @Req() req: Request,
  ) {
    await this.auth.changerMotDePasse(utilisateur, dto.ancienMotDePasse, dto.nouveauMotDePasse, infosClient(req));
    return avecMessage(null, 'Mot de passe modifié');
  }
}
