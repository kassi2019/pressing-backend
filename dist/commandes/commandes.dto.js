"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResultatImpressionDto = exports.DemanderImpressionDto = exports.TYPES_DOCUMENT_IMPRIMABLES = exports.AnnulerCommandeDto = exports.RechercheCommandesDto = exports.CreerCommandeDto = exports.AvanceDto = exports.ArticleDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const constantes_1 = require("../common/constantes");
class ArticleDto {
}
exports.ArticleDto = ArticleDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], ArticleDto.prototype, "typeVetementId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], ArticleDto.prototype, "prestationId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], ArticleDto.prototype, "variante", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", String)
], ArticleDto.prototype, "libelle", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(10_000_000),
    __metadata("design:type", Number)
], ArticleDto.prototype, "prixUnitaire", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1, { message: 'La quantité doit être au moins 1' }),
    (0, class_validator_1.Max)(50, { message: 'Quantité maximale : 50 par ligne' }),
    __metadata("design:type", Number)
], ArticleDto.prototype, "quantite", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], ArticleDto.prototype, "couleur", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], ArticleDto.prototype, "marque", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], ArticleDto.prototype, "taille", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], ArticleDto.prototype, "observations", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], ArticleDto.prototype, "defauts", void 0);
class AvanceDto {
}
exports.AvanceDto = AvanceDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.IsPositive)({ message: "Le montant de l'avance doit être positif" }),
    __metadata("design:type", Number)
], AvanceDto.prototype, "montant", void 0);
__decorate([
    (0, class_validator_1.IsIn)(Object.values(constantes_1.MOYEN_PAIEMENT), { message: 'Moyen de paiement inconnu' }),
    __metadata("design:type", String)
], AvanceDto.prototype, "moyen", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], AvanceDto.prototype, "reference", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], AvanceDto.prototype, "montantRecu", void 0);
class CreerCommandeDto {
}
exports.CreerCommandeDto = CreerCommandeDto;
__decorate([
    (0, class_validator_1.IsInt)({ message: "L'agence est obligatoire" }),
    __metadata("design:type", Number)
], CreerCommandeDto.prototype, "agenceId", void 0);
__decorate([
    (0, class_validator_1.IsInt)({ message: 'Le client est obligatoire' }),
    __metadata("design:type", Number)
], CreerCommandeDto.prototype, "clientId", void 0);
__decorate([
    (0, class_validator_1.IsIn)(Object.values(constantes_1.PRIORITE)),
    __metadata("design:type", String)
], CreerCommandeDto.prototype, "priorite", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)({}, { message: 'Date de retrait invalide' }),
    __metadata("design:type", String)
], CreerCommandeDto.prototype, "retraitPrevuLe", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], CreerCommandeDto.prototype, "observations", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Ajoutez au moins un vêtement' }),
    (0, class_validator_1.ArrayMaxSize)(100),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ArticleDto),
    __metadata("design:type", Array)
], CreerCommandeDto.prototype, "articles", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsInt)({ each: true }),
    __metadata("design:type", Array)
], CreerCommandeDto.prototype, "supplementIds", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreerCommandeDto.prototype, "remise", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], CreerCommandeDto.prototype, "motifRemise", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => AvanceDto),
    __metadata("design:type", AvanceDto)
], CreerCommandeDto.prototype, "avance", void 0);
class RechercheCommandesDto {
}
exports.RechercheCommandesDto = RechercheCommandesDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], RechercheCommandesDto.prototype, "recherche", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(24),
    __metadata("design:type", String)
], RechercheCommandesDto.prototype, "statut", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RechercheCommandesDto.prototype, "agenceId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RechercheCommandesDto.prototype, "du", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RechercheCommandesDto.prototype, "au", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], RechercheCommandesDto.prototype, "page", void 0);
class AnnulerCommandeDto {
}
exports.AnnulerCommandeDto = AnnulerCommandeDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: "Le motif d'annulation est obligatoire" }),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], AnnulerCommandeDto.prototype, "motif", void 0);
exports.TYPES_DOCUMENT_IMPRIMABLES = ['TICKET_DEPOT', 'ETIQUETTE_VETEMENT', 'RECU_PAIEMENT', 'RECU_RETRAIT'];
class DemanderImpressionDto {
}
exports.DemanderImpressionDto = DemanderImpressionDto;
__decorate([
    (0, class_validator_1.IsIn)(exports.TYPES_DOCUMENT_IMPRIMABLES, { message: 'Document inconnu' }),
    __metadata("design:type", String)
], DemanderImpressionDto.prototype, "typeDocument", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], DemanderImpressionDto.prototype, "referenceId", void 0);
class ResultatImpressionDto {
}
exports.ResultatImpressionDto = ResultatImpressionDto;
__decorate([
    (0, class_validator_1.IsIn)(['IMPRIME', 'ECHEC']),
    __metadata("design:type", String)
], ResultatImpressionDto.prototype, "statut", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], ResultatImpressionDto.prototype, "messageErreur", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ResultatImpressionDto.prototype, "demiFeuilleRestante", void 0);
//# sourceMappingURL=commandes.dto.js.map