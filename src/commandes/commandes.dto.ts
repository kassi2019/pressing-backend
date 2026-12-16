/**
 * Données reçues par l'API des commandes (validées automatiquement).
 */
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, Max,
  MaxLength, Min, ValidateNested,
} from 'class-validator';
import { MOYEN_PAIEMENT, PRIORITE } from '../common/constantes';

/** Une ligne saisie à la réception (« 3 chemises — lavage + repassage »). */
export class ArticleDto {
  /** Article du catalogue : type + prestation (le prix vient du tarif en vigueur) */
  @IsOptional() @IsInt() typeVetementId?: number;
  @IsOptional() @IsInt() prestationId?: number;
  @IsOptional() @IsString() @MaxLength(60) variante?: string;

  /** Article hors catalogue (permission commandes.article_libre) */
  @IsOptional() @IsString() @MaxLength(150) libelle?: string;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(10_000_000) prixUnitaire?: number;

  /** Une quantité de 3 crée 3 vêtements, chacun avec son QR Code (RG-004) */
  @IsInt() @Min(1, { message: 'La quantité doit être au moins 1' }) @Max(50, { message: 'Quantité maximale : 50 par ligne' })
  quantite!: number;

  @IsOptional() @IsString() @MaxLength(60) couleur?: string;
  @IsOptional() @IsString() @MaxLength(80) marque?: string;
  @IsOptional() @IsString() @MaxLength(30) taille?: string;
  @IsOptional() @IsString() @MaxLength(500) observations?: string;
  @IsOptional() @IsString() @MaxLength(500) defauts?: string;
}

export class AvanceDto {
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive({ message: "Le montant de l'avance doit être positif" })
  montant!: number;

  @IsIn(Object.values(MOYEN_PAIEMENT), { message: 'Moyen de paiement inconnu' })
  moyen!: string;

  /** Référence de la transaction Mobile Money / carte */
  @IsOptional() @IsString() @MaxLength(100) reference?: string;

  /** Espèces : somme remise par le client (pour calculer la monnaie à rendre) */
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() montantRecu?: number;
}

export class CreerCommandeDto {
  @IsInt({ message: "L'agence est obligatoire" }) agenceId!: number;
  @IsInt({ message: 'Le client est obligatoire' }) clientId!: number;

  @IsIn(Object.values(PRIORITE)) priorite!: string;
  /** Date prévue de retrait ; par défaut : délai du pressing (normal / express) */
  @IsOptional() @IsDateString({}, { message: 'Date de retrait invalide' }) retraitPrevuLe?: string;
  @IsOptional() @IsString() @MaxLength(500) observations?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Ajoutez au moins un vêtement' })
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ArticleDto)
  articles!: ArticleDto[];

  @IsOptional() @IsArray() @IsInt({ each: true }) supplementIds?: number[];

  /** Remise en montant ; motif obligatoire (RG-008) */
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) remise?: number;
  @IsOptional() @IsString() @MaxLength(300) motifRemise?: string;

  @IsOptional() @ValidateNested() @Type(() => AvanceDto) avance?: AvanceDto;
}

export class RechercheCommandesDto {
  /** Numéro de commande, code vêtement, nom ou téléphone du client */
  @IsOptional() @IsString() @MaxLength(100) recherche?: string;
  @IsOptional() @IsString() @MaxLength(24) statut?: string;
  @IsOptional() @Type(() => Number) @IsInt() agenceId?: number;
  @IsOptional() @IsDateString() du?: string;
  @IsOptional() @IsDateString() au?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}

export class AnnulerCommandeDto {
  @IsString() @IsNotEmpty({ message: "Le motif d'annulation est obligatoire" }) @MaxLength(300) motif!: string;
}

export const TYPES_DOCUMENT_IMPRIMABLES = ['TICKET_DEPOT', 'ETIQUETTE_VETEMENT', 'RECU_PAIEMENT', 'RECU_RETRAIT'] as const;

export class DemanderImpressionDto {
  @IsIn(TYPES_DOCUMENT_IMPRIMABLES as unknown as string[], { message: 'Document inconnu' }) typeDocument!: string;
  /** Reçu de paiement : id du paiement ; reçu de retrait : id du retrait */
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() referenceId?: number;
}

export class ResultatImpressionDto {
  @IsIn(['IMPRIME', 'ECHEC']) statut!: string;
  @IsOptional() @IsString() @MaxLength(500) messageErreur?: string;
  /**
   * Imprimante A4 : reste-t-il, après ce reçu, une demi-feuille pour le client
   * suivant de l'agence ? (reçu imprimé en haut d'une feuille neuve → oui ;
   * imprimé sur la demi-feuille restante → non). Absent : inchangé.
   */
  @IsOptional() @IsBoolean() demiFeuilleRestante?: boolean;
}
