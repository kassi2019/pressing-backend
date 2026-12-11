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
exports.ChangerMotDePasseDto = exports.MESSAGE_MOT_DE_PASSE = exports.REGLE_MOT_DE_PASSE = exports.RenouvellementDto = exports.ConnexionDto = void 0;
const class_validator_1 = require("class-validator");
class ConnexionDto {
}
exports.ConnexionDto = ConnexionDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le matricule est obligatoire' }),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], ConnexionDto.prototype, "matricule", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Le mot de passe est obligatoire' }),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], ConnexionDto.prototype, "motDePasse", void 0);
class RenouvellementDto {
}
exports.RenouvellementDto = RenouvellementDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], RenouvellementDto.prototype, "jetonRenouvellement", void 0);
exports.REGLE_MOT_DE_PASSE = /^(?=.*[A-Za-z])(?=.*\d).{8,100}$/;
exports.MESSAGE_MOT_DE_PASSE = 'Le mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre';
class ChangerMotDePasseDto {
}
exports.ChangerMotDePasseDto = ChangerMotDePasseDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: "L'ancien mot de passe est obligatoire" }),
    __metadata("design:type", String)
], ChangerMotDePasseDto.prototype, "ancienMotDePasse", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(8, { message: exports.MESSAGE_MOT_DE_PASSE }),
    (0, class_validator_1.Matches)(exports.REGLE_MOT_DE_PASSE, { message: exports.MESSAGE_MOT_DE_PASSE }),
    __metadata("design:type", String)
], ChangerMotDePasseDto.prototype, "nouveauMotDePasse", void 0);
//# sourceMappingURL=auth.dto.js.map