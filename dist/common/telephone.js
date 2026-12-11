"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normaliserTelephone = normaliserTelephone;
exports.masquerTelephone = masquerTelephone;
function normaliserTelephone(saisie) {
    let chiffres = (saisie || '').replace(/\D/g, '');
    if (chiffres.startsWith('00'))
        chiffres = chiffres.slice(2);
    if (chiffres.startsWith('225') && chiffres.length === 13)
        chiffres = chiffres.slice(3);
    return chiffres;
}
function masquerTelephone(telephone) {
    if (!telephone || telephone.length < 6)
        return telephone;
    const debut = telephone.slice(0, 2);
    const fin = telephone.slice(-2);
    return `${debut} ** ** ** ${fin}`;
}
//# sourceMappingURL=telephone.js.map