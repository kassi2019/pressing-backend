"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleIdempotenceValide = cleIdempotenceValide;
exports.executerUneFois = executerUneFois;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
function cleIdempotenceValide(cle) {
    if (!cle)
        return null;
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(cle))
        throw new common_1.BadRequestException("Clé d'idempotence invalide");
    return cle;
}
async function executerUneFois(prisma, pressingId, cleBrute, portee, action) {
    const cle = cleIdempotenceValide(cleBrute);
    const dejaTraitee = async () => {
        if (!cle)
            return null;
        const d = await prisma.cleIdempotence.findUnique({ where: { pressingId_cle: { pressingId, cle } } });
        if (d && d.portee !== portee)
            throw new common_1.BadRequestException("Clé d'idempotence déjà utilisée pour une autre opération");
        return d;
    };
    const avant = await dejaTraitee();
    if (avant?.resultatId)
        return { id: Number(avant.resultatId), deja: true };
    try {
        const id = await prisma.$transaction(async (tx) => {
            if (cle)
                await tx.cleIdempotence.create({ data: { pressingId, cle, portee } });
            const resultat = await action(tx);
            if (cle) {
                await tx.cleIdempotence.update({ where: { pressingId_cle: { pressingId, cle } }, data: { resultatId: String(resultat) } });
            }
            return resultat;
        }, { timeout: 20_000 });
        return { id, deja: false };
    }
    catch (erreur) {
        if (cle && erreur instanceof client_1.Prisma.PrismaClientKnownRequestError && erreur.code === 'P2002') {
            const d = await dejaTraitee();
            if (d?.resultatId)
                return { id: Number(d.resultatId), deja: true };
            throw new common_1.ConflictException('Cette opération est déjà en cours d’enregistrement. Patientez puis actualisez.');
        }
        throw erreur;
    }
}
//# sourceMappingURL=idempotence.js.map