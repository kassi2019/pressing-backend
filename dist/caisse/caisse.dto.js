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
exports.RechercheOperationsDto = exports.RechercheSessionsDto = exports.CloturerSessionDto = exports.ModifierFondDto = exports.OuvrirSessionDto = exports.RembourserDto = exports.EncaisserDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const constantes_1 = require("../common/constantes");
const MONTANT_MAX = 100_000_000;
class EncaisserDto {
}
exports.EncaisserDto = EncaisserDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.IsPositive)({ message: 'Le montant doit être positif' }),
    (0, class_validator_1.Max)(MONTANT_MAX),
    __metadata("design:type", Number)
], EncaisserDto.prototype, "montant", void 0);
__decorate([
    (0, class_validator_1.IsIn)(Object.values(constantes_1.MOYEN_PAIEMENT), { message: 'Moyen de paiement inconnu' }),
    __metadata("design:type", String)
], EncaisserDto.prototype, "moyen", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], EncaisserDto.prototype, "reference", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.IsPositive)(),
    (0, class_validator_1.Max)(MONTANT_MAX),
    __metadata("design:type", Number)
], EncaisserDto.prototype, "montantRecu", void 0);
class RembourserDto {
}
exports.RembourserDto = RembourserDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.IsPositive)({ message: 'Le montant doit être positif' }),
    (0, class_validator_1.Max)(MONTANT_MAX),
    __metadata("design:type", Number)
], RembourserDto.prototype, "montant", void 0);
__decorate([
    (0, class_validator_1.IsIn)(Object.values(constantes_1.MOYEN_PAIEMENT), { message: 'Moyen de paiement inconnu' }),
    __metadata("design:type", String)
], RembourserDto.prototype, "moyen", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], RembourserDto.prototype, "reference", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le motif du remboursement est obligatoire' }),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], RembourserDto.prototype, "motif", void 0);
class OuvrirSessionDto {
}
exports.OuvrirSessionDto = OuvrirSessionDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], OuvrirSessionDto.prototype, "agenceId", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(MONTANT_MAX),
    __metadata("design:type", Number)
], OuvrirSessionDto.prototype, "fondDeCaisse", void 0);
class ModifierFondDto {
}
exports.ModifierFondDto = ModifierFondDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(MONTANT_MAX),
    __metadata("design:type", Number)
], ModifierFondDto.prototype, "fondDeCaisse", void 0);
class CloturerSessionDto {
}
exports.CloturerSessionDto = CloturerSessionDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(MONTANT_MAX),
    __metadata("design:type", Number)
], CloturerSessionDto.prototype, "montantCompte", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], CloturerSessionDto.prototype, "observations", void 0);
class RechercheSessionsDto {
}
exports.RechercheSessionsDto = RechercheSessionsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RechercheSessionsDto.prototype, "agenceId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RechercheSessionsDto.prototype, "utilisateurId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['OUVERTE', 'CLOTUREE']),
    __metadata("design:type", String)
], RechercheSessionsDto.prototype, "statut", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RechercheSessionsDto.prototype, "du", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RechercheSessionsDto.prototype, "au", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], RechercheSessionsDto.prototype, "page", void 0);
class RechercheOperationsDto {
}
exports.RechercheOperationsDto = RechercheOperationsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RechercheOperationsDto.prototype, "agenceId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RechercheOperationsDto.prototype, "sessionId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(Object.values(constantes_1.MOYEN_PAIEMENT)),
    __metadata("design:type", String)
], RechercheOperationsDto.prototype, "moyen", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(Object.values(constantes_1.TYPE_PAIEMENT)),
    __metadata("design:type", String)
], RechercheOperationsDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RechercheOperationsDto.prototype, "du", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], RechercheOperationsDto.prototype, "au", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], RechercheOperationsDto.prototype, "page", void 0);
//# sourceMappingURL=caisse.dto.js.map