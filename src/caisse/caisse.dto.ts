import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, Max, MaxLength, Min } from 'class-validator';
import { MOYEN_PAIEMENT, TYPE_PAIEMENT } from '../common/constantes';

/** Plafond de saisie (évite les fautes de frappe du type 1 000 000 000) */
const MONTANT_MAX = 100_000_000;

export class EncaisserDto {
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive({ message: 'Le montant doit être positif' }) @Max(MONTANT_MAX)
  montant!: number;

  @IsIn(Object.values(MOYEN_PAIEMENT), { message: 'Moyen de paiement inconnu' })
  moyen!: string;

  /** Référence de la transaction Mobile Money / carte */
  @IsOptional() @IsString() @MaxLength(100) reference?: string;

  /** Espèces : somme remise par le client (monnaie à rendre) */
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(MONTANT_MAX) montantRecu?: number;
}

export class RembourserDto {
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive({ message: 'Le montant doit être positif' }) @Max(MONTANT_MAX)
  montant!: number;

  @IsIn(Object.values(MOYEN_PAIEMENT), { message: 'Moyen de paiement inconnu' })
  moyen!: string;

  @IsOptional() @IsString() @MaxLength(100) reference?: string;

  /** RG-008 : motif obligatoire */
  @IsString() @IsNotEmpty({ message: 'Le motif du remboursement est obligatoire' }) @MaxLength(300)
  motif!: string;
}

export class OuvrirSessionDto {
  @Type(() => Number) @IsInt() agenceId!: number;

  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(MONTANT_MAX)
  fondDeCaisse!: number;
}

export class ModifierFondDto {
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(MONTANT_MAX)
  fondDeCaisse!: number;
}

export class CloturerSessionDto {
  /** Espèces comptées dans le tiroir */
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(MONTANT_MAX)
  montantCompte!: number;

  /** Obligatoire s'il y a un écart */
  @IsOptional() @IsString() @MaxLength(500) observations?: string;
}

export class RechercheSessionsDto {
  @IsOptional() @Type(() => Number) @IsInt() agenceId?: number;
  @IsOptional() @Type(() => Number) @IsInt() utilisateurId?: number;
  @IsOptional() @IsIn(['OUVERTE', 'CLOTUREE']) statut?: string;
  @IsOptional() @IsDateString() du?: string;
  @IsOptional() @IsDateString() au?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}

export class RechercheOperationsDto {
  @IsOptional() @Type(() => Number) @IsInt() agenceId?: number;
  @IsOptional() @Type(() => Number) @IsInt() sessionId?: number;
  @IsOptional() @IsIn(Object.values(MOYEN_PAIEMENT)) moyen?: string;
  @IsOptional() @IsIn(Object.values(TYPE_PAIEMENT)) type?: string;
  @IsOptional() @IsDateString() du?: string;
  @IsOptional() @IsDateString() au?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}
