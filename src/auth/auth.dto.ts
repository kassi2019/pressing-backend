/**
 * Données attendues par les routes de connexion (vérifiées automatiquement).
 */
import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ConnexionDto {
  @IsString()
  @IsNotEmpty({ message: 'Le matricule est obligatoire' })
  @MaxLength(30)
  matricule!: string;

  @IsString()
  @IsNotEmpty({ message: 'Le mot de passe est obligatoire' })
  @MaxLength(100)
  motDePasse!: string;
}

export class RenouvellementDto {
  @IsString()
  @IsNotEmpty()
  jetonRenouvellement!: string;
}

/** Règle commune des mots de passe : 8 caractères minimum, au moins une lettre et un chiffre. */
export const REGLE_MOT_DE_PASSE = /^(?=.*[A-Za-z])(?=.*\d).{8,100}$/;
export const MESSAGE_MOT_DE_PASSE = 'Le mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre';

export class ChangerMotDePasseDto {
  @IsString()
  @IsNotEmpty({ message: "L'ancien mot de passe est obligatoire" })
  ancienMotDePasse!: string;

  @IsString()
  @MinLength(8, { message: MESSAGE_MOT_DE_PASSE })
  @Matches(REGLE_MOT_DE_PASSE, { message: MESSAGE_MOT_DE_PASSE })
  nouveauMotDePasse!: string;
}
