/**
 * =============================================================================
 * SERVICE DE CONNEXION (par matricule)
 * =============================================================================
 * Cahier §13 : « JWT court + refresh token rotatif, révocable » et protection
 * contre la force brute.
 *
 *   - connecter()    : matricule + mot de passe → jeton d'accès (15 min) +
 *                      jeton de renouvellement (7 jours) ;
 *   - renouveler()   : échange un jeton de renouvellement contre une nouvelle
 *                      paire (l'ancien est révoqué = rotation). Si un jeton
 *                      déjà utilisé est présenté (vol probable), toutes les
 *                      sessions de l'utilisateur sont révoquées ;
 *   - deconnecter()  : révoque le jeton de renouvellement ;
 *   - blocage temporaire du compte après plusieurs échecs (LOGIN_MAX_ATTEMPTS).
 *
 * Les mots de passe sont stockés sous forme d'empreinte bcrypt, jamais en clair.
 * Les jetons de renouvellement sont stockés sous forme d'empreinte SHA-256.
 * =============================================================================
 */
import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { STATUT_PRESSING } from '../common/constantes';
import { erreurEssaiExpire, essaiExpire } from '../common/essai';
import { normaliserMatricule } from '../common/matricule';
import { ContenuJeton } from './jwt.strategy';
import { chargerUtilisateurConnecte, UtilisateurConnecte } from './utilisateur-connecte';

/** Informations sur la requête, pour le journal et les sessions. */
export interface InfosClient {
  adresseIp?: string;
  navigateur?: string;
}

const MESSAGE_ECHEC = 'Matricule ou mot de passe incorrect';
const empreinte = (jeton: string) => createHash('sha256').update(jeton).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private audit: AuditService,
  ) {}

  async connecter(matriculeSaisi: string, motDePasse: string, client: InfosClient) {
    const matricule = normaliserMatricule(matriculeSaisi);
    const utilisateur = await this.prisma.utilisateur.findUnique({
      where: { matricule },
      include: { pressing: { select: { statut: true, finEssaiLe: true } } },
    });

    // Compte temporairement bloqué après trop d'échecs
    if (utilisateur?.bloqueJusquA && utilisateur.bloqueJusquA > new Date()) {
      const minutes = Math.ceil((utilisateur.bloqueJusquA.getTime() - Date.now()) / 60000);
      throw new UnauthorizedException(
        `Trop de tentatives échouées. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`,
      );
    }

    const motDePasseCorrect =
      !!utilisateur && utilisateur.actif && (await bcrypt.compare(motDePasse, utilisateur.motDePasseHash));

    if (!utilisateur || !motDePasseCorrect) {
      await this.noterEchec(utilisateur?.id ?? null, utilisateur?.pressingId ?? null, matricule, client);
      // Message volontairement neutre (cahier E01) : on ne dit pas ce qui est faux
      throw new UnauthorizedException(MESSAGE_ECHEC);
    }

    if (utilisateur.pressing?.statut === STATUT_PRESSING.FERME) {
      throw new UnauthorizedException('Ce pressing est fermé. Contactez le support.');
    }
    // Vérifié après le mot de passe : on ne révèle rien à qui teste des matricules
    if (essaiExpire(utilisateur.pressing)) throw erreurEssaiExpire();

    await this.prisma.utilisateur.update({
      where: { id: utilisateur.id },
      data: { echecsConnexion: 0, bloqueJusquA: null, derniereConnexion: new Date() },
    });
    await this.audit.enregistrer({
      pressingId: utilisateur.pressingId,
      utilisateurId: utilisateur.id,
      action: 'CONNEXION',
      entite: 'Utilisateur',
      entiteId: String(utilisateur.id),
      adresseIp: client.adresseIp,
    });

    return this.ouvrirSession(utilisateur.id, utilisateur.matricule, client);
  }

  async renouveler(jeton: string, client: InfosClient) {
    const enregistrement = await this.prisma.jetonRenouvellement.findUnique({
      where: { empreinte: empreinte(jeton) },
      include: {
        utilisateur: {
          select: { id: true, matricule: true, actif: true, pressingId: true, pressing: { select: { finEssaiLe: true } } },
        },
      },
    });
    if (!enregistrement) throw new UnauthorizedException('Session expirée, veuillez vous reconnecter.');

    // Jeton déjà utilisé ou révoqué : réutilisation suspecte → on coupe tout
    if (enregistrement.revoqueLe) {
      await this.revoquerToutesLesSessions(enregistrement.utilisateurId);
      await this.audit.enregistrer({
        pressingId: enregistrement.utilisateur.pressingId,
        utilisateurId: enregistrement.utilisateurId,
        action: 'REUTILISATION_JETON',
        entite: 'Utilisateur',
        entiteId: String(enregistrement.utilisateurId),
        adresseIp: client.adresseIp,
      });
      throw new UnauthorizedException('Session invalide, veuillez vous reconnecter.');
    }
    if (enregistrement.expireLe < new Date() || !enregistrement.utilisateur.actif) {
      throw new UnauthorizedException('Session expirée, veuillez vous reconnecter.');
    }
    if (essaiExpire(enregistrement.utilisateur.pressing)) throw erreurEssaiExpire();

    const session = await this.ouvrirSession(enregistrement.utilisateur.id, enregistrement.utilisateur.matricule, client);
    await this.prisma.jetonRenouvellement.update({
      where: { id: enregistrement.id },
      data: { revoqueLe: new Date(), remplacePar: session.idJeton },
    });
    return session;
  }

  async deconnecter(jeton: string | undefined, utilisateur: UtilisateurConnecte, client: InfosClient) {
    if (jeton) {
      await this.prisma.jetonRenouvellement.updateMany({
        where: { empreinte: empreinte(jeton), utilisateurId: utilisateur.id, revoqueLe: null },
        data: { revoqueLe: new Date() },
      });
    }
    await this.audit.enregistrer({
      pressingId: utilisateur.pressingId,
      utilisateurId: utilisateur.id,
      action: 'DECONNEXION',
      entite: 'Utilisateur',
      entiteId: String(utilisateur.id),
      adresseIp: client.adresseIp,
    });
  }

  async changerMotDePasse(utilisateur: UtilisateurConnecte, ancien: string, nouveau: string, client: InfosClient) {
    const compte = await this.prisma.utilisateur.findUniqueOrThrow({ where: { id: utilisateur.id } });
    if (!(await bcrypt.compare(ancien, compte.motDePasseHash))) {
      throw new BadRequestException("L'ancien mot de passe est incorrect.");
    }
    if (ancien === nouveau) {
      throw new BadRequestException("Le nouveau mot de passe doit être différent de l'ancien.");
    }
    await this.prisma.utilisateur.update({
      where: { id: utilisateur.id },
      data: { motDePasseHash: await bcrypt.hash(nouveau, 10), doitChangerMdp: false },
    });
    await this.audit.enregistrer({
      pressingId: utilisateur.pressingId,
      utilisateurId: utilisateur.id,
      action: 'CHANGEMENT_MOT_DE_PASSE',
      entite: 'Utilisateur',
      entiteId: String(utilisateur.id),
      adresseIp: client.adresseIp,
    });
  }

  /** Crée le jeton d'accès + un jeton de renouvellement, et renvoie le profil. */
  private async ouvrirSession(utilisateurId: number, matricule: string, client: InfosClient) {
    const contenu: ContenuJeton = { sub: utilisateurId, matricule };
    const jetonAcces = await this.jwt.signAsync(contenu);

    const jetonRenouvellement = randomBytes(48).toString('hex');
    const jours = Number(this.config.get('REFRESH_TOKEN_DAYS') ?? 7);
    const enregistrement = await this.prisma.jetonRenouvellement.create({
      data: {
        utilisateurId,
        empreinte: empreinte(jetonRenouvellement),
        expireLe: new Date(Date.now() + jours * 24 * 3600 * 1000),
        adresseIp: client.adresseIp?.slice(0, 64),
        navigateur: client.navigateur?.slice(0, 300),
      },
    });

    const utilisateur = await chargerUtilisateurConnecte(this.prisma, utilisateurId);
    return { jetonAcces, jetonRenouvellement, idJeton: enregistrement.id, utilisateur };
  }

  private async noterEchec(utilisateurId: number | null, pressingId: number | null, matricule: string, client: InfosClient) {
    if (utilisateurId) {
      const max = Number(this.config.get('LOGIN_MAX_ATTEMPTS') ?? 5);
      const minutes = Number(this.config.get('LOGIN_LOCK_MINUTES') ?? 15);
      const compte = await this.prisma.utilisateur.update({
        where: { id: utilisateurId },
        data: { echecsConnexion: { increment: 1 } },
        select: { echecsConnexion: true },
      });
      if (compte.echecsConnexion >= max) {
        await this.prisma.utilisateur.update({
          where: { id: utilisateurId },
          data: { echecsConnexion: 0, bloqueJusquA: new Date(Date.now() + minutes * 60000) },
        });
      }
    }
    await this.audit.enregistrer({
      pressingId,
      utilisateurId,
      action: 'ECHEC_CONNEXION',
      entite: 'Utilisateur',
      entiteId: matricule,
      adresseIp: client.adresseIp,
    });
  }

  private revoquerToutesLesSessions(utilisateurId: number) {
    return this.prisma.jetonRenouvellement.updateMany({
      where: { utilisateurId, revoqueLe: null },
      data: { revoqueLe: new Date() },
    });
  }
}
