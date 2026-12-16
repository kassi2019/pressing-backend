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
exports.CommandesService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const crypto_1 = require("crypto");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const permissions_1 = require("../common/permissions");
const abonnement_1 = require("../common/abonnement");
const caisse_1 = require("../common/caisse");
const constantes_1 = require("../common/constantes");
const telephone_1 = require("../common/telephone");
const utilisateur_connecte_1 = require("../auth/utilisateur-connecte");
const PORTEE_CREATION = 'POST /commandes';
const TAILLE_PAGE = 25;
const arrondir = (n) => Math.round(n * 100) / 100;
const nouveauJeton = () => (0, crypto_1.randomBytes)(16).toString('hex');
let CommandesService = class CommandesService {
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async creer(u, dto, cleIdempotence) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const cle = this.cleValide(cleIdempotence);
        if (cle) {
            const deja = await this.prisma.cleIdempotence.findUnique({ where: { pressingId_cle: { pressingId, cle } } });
            if (deja?.resultatId)
                return { commande: await this.detail(u, Number(deja.resultatId)), dejaCreee: true };
        }
        (0, utilisateur_connecte_1.verifierAccesAgence)(u, dto.agenceId);
        const [pressing, agence, client, utilisateur] = await Promise.all([
            this.prisma.pressing.findUniqueOrThrow({ where: { id: pressingId } }),
            this.prisma.agence.findFirst({ where: { id: dto.agenceId, pressingId, actif: true } }),
            this.prisma.client.findFirst({ where: { id: dto.clientId, pressingId } }),
            this.prisma.utilisateur.findUniqueOrThrow({ where: { id: u.id }, select: { remiseMaxPct: true } }),
        ]);
        if (!agence)
            throw new common_1.BadRequestException('Agence inconnue ou désactivée');
        if (!client)
            throw new common_1.BadRequestException('Client introuvable');
        if (client.archive)
            throw new common_1.BadRequestException('Ce client est archivé : réactivez sa fiche avant de créer une commande');
        await (0, abonnement_1.verifierLimiteCommandes)(this.prisma, pressingId);
        const lignes = await this.calculerLignes(u, pressingId, dto.articles);
        const sousTotal = arrondir(lignes.reduce((s, l) => s + l.prixUnitaire * l.article.quantite, 0));
        const idsSupplements = [...new Set(dto.supplementIds ?? [])];
        const supplements = idsSupplements.length
            ? await this.prisma.supplement.findMany({ where: { pressingId, actif: true, id: { in: idsSupplements } } })
            : [];
        if (supplements.length !== idsSupplements.length)
            throw new common_1.BadRequestException('Supplément inconnu ou désactivé');
        const lignesSupplements = supplements.map((s) => ({
            supplementId: s.id,
            libelle: s.type === 'POURCENTAGE' ? `${s.nom} (${Number(s.valeur)} %)` : s.nom,
            montant: s.type === 'POURCENTAGE' ? arrondir((sousTotal * Number(s.valeur)) / 100) : Number(s.valeur),
        }));
        const montantSupplements = arrondir(lignesSupplements.reduce((s, l) => s + l.montant, 0));
        const remise = arrondir(dto.remise ?? 0);
        const base = arrondir(sousTotal + montantSupplements);
        if (remise > 0)
            this.verifierRemise(u, remise, base, Number(utilisateur.remiseMaxPct), dto.motifRemise);
        const montantTotal = arrondir(base - remise);
        const avance = dto.avance && dto.avance.montant > 0 ? { ...dto.avance, montant: arrondir(dto.avance.montant) } : null;
        if (avance) {
            if (!u.permissions.includes(permissions_1.PERMISSIONS.CAISSE_ENCAISSER.code)) {
                throw new common_1.ForbiddenException("Vous n'avez pas le droit d'encaisser : laissez l'avance à 0, la caisse encaissera.");
            }
            if (avance.montant > montantTotal) {
                throw new common_1.BadRequestException('Le montant payé ne peut pas dépasser le total de la commande (RG-007)');
            }
            if (avance.montantRecu != null && (avance.moyen !== 'ESPECES' || avance.montantRecu < avance.montant)) {
                throw new common_1.BadRequestException("Montant reçu incohérent : il ne concerne que les espèces et doit couvrir l'avance");
            }
        }
        const maintenant = new Date();
        let retraitPrevuLe;
        if (dto.retraitPrevuLe) {
            retraitPrevuLe = new Date(dto.retraitPrevuLe);
            const debutJour = new Date(maintenant);
            debutJour.setUTCHours(0, 0, 0, 0);
            if (retraitPrevuLe < debutJour)
                throw new common_1.BadRequestException('La date de retrait ne peut pas être dans le passé');
        }
        else {
            retraitPrevuLe = new Date(maintenant.getTime() + this.delaiHeures(pressing, dto.priorite, lignes) * 3_600_000);
        }
        const annee = maintenant.getUTCFullYear();
        let commandeId;
        try {
            commandeId = await this.prisma.$transaction(async (tx) => {
                if (cle)
                    await tx.cleIdempotence.create({ data: { pressingId, cle, portee: PORTEE_CREATION } });
                const sequence = await this.prochainNumero(tx, pressingId, agence.id, annee);
                const numeroCourt = String(sequence).padStart(6, '0');
                const numero = `${pressing.code}-${agence.code}-${annee}-${numeroCourt}`;
                const prefixeVetement = `${agence.code}${String(annee).slice(-2)}-${numeroCourt}`;
                let rang = 0;
                const vetements = lignes.flatMap((l) => Array.from({ length: l.article.quantite }, () => {
                    rang += 1;
                    return {
                        pressingId,
                        code: `${prefixeVetement}-${String(rang).padStart(2, '0')}`,
                        typeVetementId: l.typeVetementId,
                        prestationId: l.prestationId,
                        libelle: l.libelle,
                        quantite: 1,
                        prixUnitaire: l.prixUnitaire,
                        montantLigne: l.prixUnitaire,
                        couleur: l.article.couleur?.trim() || null,
                        marque: l.article.marque?.trim() || null,
                        taille: l.article.taille?.trim() || null,
                        observations: l.article.observations?.trim() || null,
                        defauts: l.article.defauts?.trim() || null,
                        circuit: l.circuit,
                        statut: constantes_1.STATUT_VETEMENT.RECEIVED,
                    };
                }));
                const montantPaye = avance?.montant ?? 0;
                const commande = await tx.commande.create({
                    data: {
                        pressingId,
                        agenceId: agence.id,
                        clientId: client.id,
                        numero,
                        deposeLe: maintenant,
                        retraitPrevuLe,
                        priorite: dto.priorite,
                        statut: constantes_1.STATUT_COMMANDE.RECEIVED,
                        sousTotal,
                        montantSupplements,
                        montantRemise: remise,
                        motifRemise: remise > 0 ? dto.motifRemise.trim() : null,
                        montantTotal,
                        montantPaye,
                        solde: arrondir(montantTotal - montantPaye),
                        observations: dto.observations?.trim() || null,
                        creeParId: u.id,
                        vetements: { create: vetements },
                        supplements: { create: lignesSupplements.map((s) => ({ ...s, pressingId })) },
                    },
                    select: { id: true, vetements: { select: { id: true } } },
                });
                await tx.qrCode.createMany({
                    data: [
                        { pressingId, commandeId: commande.id, type: 'COMMANDE', jeton: nouveauJeton() },
                        ...commande.vetements.map((v) => ({ pressingId, vetementId: v.id, type: 'VETEMENT', jeton: nouveauJeton() })),
                    ],
                });
                await tx.evenementProduction.createMany({
                    data: commande.vetements.map((v) => ({
                        pressingId,
                        vetementId: v.id,
                        utilisateurId: u.id,
                        agenceId: agence.id,
                        ancienStatut: null,
                        nouveauStatut: constantes_1.STATUT_VETEMENT.RECEIVED,
                        source: 'MANUEL',
                        commentaire: 'Réception',
                    })),
                });
                if (avance) {
                    const sessionCaisseId = await (0, caisse_1.sessionOuverte)(tx, pressingId, agence.id, u.id);
                    await tx.paiement.create({
                        data: {
                            pressingId,
                            commandeId: commande.id,
                            sessionCaisseId,
                            type: constantes_1.TYPE_PAIEMENT.PAIEMENT,
                            montant: avance.montant,
                            moyen: avance.moyen,
                            reference: avance.reference?.trim() || null,
                            montantRecu: avance.moyen === 'ESPECES' && avance.montantRecu ? avance.montantRecu : null,
                            recuParId: u.id,
                        },
                    });
                }
                if (cle) {
                    await tx.cleIdempotence.update({
                        where: { pressingId_cle: { pressingId, cle } },
                        data: { resultatId: String(commande.id) },
                    });
                }
                return commande.id;
            }, { timeout: 20_000 });
        }
        catch (erreur) {
            if (cle && erreur instanceof client_1.Prisma.PrismaClientKnownRequestError && erreur.code === 'P2002') {
                const deja = await this.prisma.cleIdempotence.findUnique({ where: { pressingId_cle: { pressingId, cle } } });
                if (deja?.resultatId)
                    return { commande: await this.detail(u, Number(deja.resultatId)), dejaCreee: true };
                throw new common_1.ConflictException('Cette commande est déjà en cours d’enregistrement. Patientez puis actualisez.');
            }
            throw erreur;
        }
        const commande = await this.detail(u, commandeId);
        await this.audit.enregistrer({
            pressingId, utilisateurId: u.id, action: 'CREATION', entite: 'Commande', entiteId: commandeId,
            details: { numero: commande.numero, total: montantTotal, remise, avance: avance?.montant ?? 0, vetements: commande.vetements.length },
        });
        return { commande, dejaCreee: false };
    }
    async calculerLignes(u, pressingId, articles) {
        const idsTypes = [...new Set(articles.map((a) => a.typeVetementId).filter((x) => !!x))];
        const idsPrestations = [...new Set(articles.map((a) => a.prestationId).filter((x) => !!x))];
        const [types, prestations, tarifs] = await Promise.all([
            this.prisma.typeVetement.findMany({ where: { pressingId, actif: true, id: { in: idsTypes } } }),
            this.prisma.prestation.findMany({ where: { pressingId, actif: true, id: { in: idsPrestations } } }),
            this.prisma.tarif.findMany({
                where: { pressingId, valideJusquAu: null, typeVetementId: { in: idsTypes }, prestationId: { in: idsPrestations } },
            }),
        ]);
        const type = new Map(types.map((t) => [t.id, t]));
        const prestation = new Map(prestations.map((p) => [p.id, p]));
        const articleLibreAutorise = u.permissions.includes(permissions_1.PERMISSIONS.COMMANDES_ARTICLE_LIBRE.code);
        return articles.map((a, i) => {
            const n = `Ligne ${i + 1}`;
            const t = a.typeVetementId ? type.get(a.typeVetementId) : undefined;
            const p = a.prestationId ? prestation.get(a.prestationId) : undefined;
            if (a.typeVetementId && !t)
                throw new common_1.BadRequestException(`${n} : type de vêtement inconnu ou désactivé`);
            if (a.prestationId && !p)
                throw new common_1.BadRequestException(`${n} : prestation inconnue ou désactivée`);
            const variante = a.variante?.trim() || null;
            if (t && p && a.prixUnitaire === undefined) {
                const tarif = tarifs.find((x) => x.typeVetementId === t.id && x.prestationId === p.id && (x.variante ?? null) === variante);
                if (!tarif)
                    throw new common_1.BadRequestException(`${n} : aucun tarif pour « ${t.nom} — ${p.nom}${variante ? ` (${variante})` : ''} »`);
                return {
                    article: a,
                    typeVetementId: t.id,
                    prestationId: p.id,
                    libelle: `${t.nom} — ${p.nom}${variante ? ` (${variante})` : ''}`,
                    prixUnitaire: Number(tarif.prix),
                    circuit: p.circuit,
                    dureeHeures: p.dureeDefautHeures,
                };
            }
            if (!articleLibreAutorise) {
                throw new common_1.ForbiddenException(`${n} : choisissez un vêtement et une prestation du catalogue (prix libre non autorisé pour votre profil)`);
            }
            const libelle = a.libelle?.trim() || (t && p ? `${t.nom} — ${p.nom}` : '');
            if (!libelle)
                throw new common_1.BadRequestException(`${n} : indiquez le nom de l'article`);
            if (a.prixUnitaire === undefined)
                throw new common_1.BadRequestException(`${n} : indiquez le prix de l'article`);
            return {
                article: a,
                typeVetementId: t?.id ?? null,
                prestationId: p?.id ?? null,
                libelle,
                prixUnitaire: arrondir(a.prixUnitaire),
                circuit: p?.circuit ?? null,
                dureeHeures: p?.dureeDefautHeures ?? null,
            };
        });
    }
    verifierRemise(u, remise, base, pctMax, motif) {
        if (!motif?.trim())
            throw new common_1.BadRequestException('Indiquez le motif de la remise');
        if (remise > base)
            throw new common_1.BadRequestException('La remise ne peut pas dépasser le montant de la commande');
        if (u.permissions.includes(permissions_1.PERMISSIONS.COMMANDES_REMISE.code))
            return;
        const plafond = arrondir((base * pctMax) / 100);
        if (remise > plafond) {
            throw new common_1.ForbiddenException(pctMax > 0
                ? `Remise limitée à ${pctMax} % pour votre profil (${plafond} maximum). Demandez au gérant.`
                : "Votre profil ne permet pas d'accorder de remise. Demandez au gérant.");
        }
    }
    delaiHeures(pressing, priorite, lignes) {
        if (priorite === constantes_1.PRIORITE.EXPRESS)
            return pressing.delaiExpressHeures;
        return Math.max(pressing.delaiNormalHeures, ...lignes.map((l) => l.dureeHeures ?? 0));
    }
    async prochainNumero(tx, pressingId, agenceId, annee) {
        const lignes = await tx.$queryRaw `
      MERGE [dbo].[compteurs_commandes] WITH (HOLDLOCK) AS c
      USING (SELECT ${pressingId} AS pressing_id, ${agenceId} AS agence_id, ${annee} AS annee) AS s
        ON c.pressing_id = s.pressing_id AND c.agence_id = s.agence_id AND c.annee = s.annee
      WHEN MATCHED THEN UPDATE SET dernier_numero = c.dernier_numero + 1
      WHEN NOT MATCHED THEN INSERT (pressing_id, agence_id, annee, dernier_numero) VALUES (s.pressing_id, s.agence_id, s.annee, 1)
      OUTPUT inserted.dernier_numero;`;
        return lignes[0].dernier_numero;
    }
    cleValide(cle) {
        if (!cle)
            return null;
        if (!/^[A-Za-z0-9_-]{8,80}$/.test(cle))
            throw new common_1.BadRequestException("Clé d'idempotence invalide");
        return cle;
    }
    async rechercher(u, f) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        if (f.agenceId)
            (0, utilisateur_connecte_1.verifierAccesAgence)(u, f.agenceId);
        const where = {
            pressingId,
            agenceId: { in: f.agenceId ? [f.agenceId] : u.agenceIds },
        };
        if (f.statut === 'EN_COURS') {
            where.statut = { in: [constantes_1.STATUT_COMMANDE.RECEIVED, constantes_1.STATUT_COMMANDE.IN_PROGRESS, constantes_1.STATUT_COMMANDE.READY, constantes_1.STATUT_COMMANDE.PARTIALLY_DELIVERED] };
        }
        else if (f.statut === 'EN_RETARD') {
            where.statut = { in: [constantes_1.STATUT_COMMANDE.RECEIVED, constantes_1.STATUT_COMMANDE.IN_PROGRESS] };
            where.retraitPrevuLe = { lt: new Date() };
        }
        else if (f.statut === 'A_RETIRER') {
            where.statut = { notIn: [constantes_1.STATUT_COMMANDE.CANCELLED, constantes_1.STATUT_COMMANDE.DELIVERED] };
            where.vetements = { some: { statut: constantes_1.STATUT_VETEMENT.READY } };
        }
        else if (f.statut === 'SOLDE_DU') {
            where.statut = { not: constantes_1.STATUT_COMMANDE.CANCELLED };
            where.solde = { gt: 0 };
        }
        else if (f.statut) {
            where.statut = f.statut;
        }
        if (f.du || f.au) {
            const au = f.au ? new Date(f.au) : undefined;
            if (au)
                au.setUTCHours(23, 59, 59, 999);
            where.deposeLe = { gte: f.du ? new Date(f.du) : undefined, lte: au };
        }
        const texte = f.recherche?.trim();
        if (texte) {
            const chiffres = (0, telephone_1.normaliserTelephone)(texte);
            where.OR = [
                { numero: { contains: texte } },
                { client: { nomComplet: { contains: texte } } },
                { vetements: { some: { code: { contains: texte } } } },
                ...(chiffres.length >= 4 ? [{ client: { telephone: { contains: chiffres } } }] : []),
            ];
        }
        const page = f.page ?? 1;
        const [total, elements] = await Promise.all([
            this.prisma.commande.count({ where }),
            this.prisma.commande.findMany({
                where,
                orderBy: { deposeLe: 'desc' },
                skip: (page - 1) * TAILLE_PAGE,
                take: TAILLE_PAGE,
                select: {
                    id: true, numero: true, deposeLe: true, retraitPrevuLe: true, priorite: true, statut: true,
                    montantTotal: true, montantPaye: true, solde: true,
                    client: { select: { id: true, nomComplet: true, telephone: true } },
                    agence: { select: { id: true, nom: true } },
                    _count: { select: { vetements: true } },
                },
            }),
        ]);
        const prets = elements.length
            ? await this.prisma.vetement.groupBy({
                by: ['commandeId'],
                where: { pressingId, commandeId: { in: elements.map((e) => e.id) }, statut: constantes_1.STATUT_VETEMENT.READY },
                _count: true,
            })
            : [];
        const nbPrets = new Map(prets.map((p) => [p.commandeId, p._count]));
        return { elements: elements.map((e) => ({ ...e, vetementsPrets: nbPrets.get(e.id) ?? 0 })), total, page, taille: TAILLE_PAGE };
    }
    async detail(u, id) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const c = await this.prisma.commande.findFirst({
            where: { id, pressingId },
            include: {
                agence: { select: { id: true, code: true, nom: true, adresse: true, telephone: true, demiFeuilleDisponible: true } },
                client: { select: { id: true, nomComplet: true, telephone: true } },
                creePar: { select: { matricule: true, nom: true, prenoms: true } },
                pressing: { select: { nom: true, telephone: true, adresse: true, logoUrl: true, enteteTicket: true, piedTicket: true, conditionsTicket: true, devise: true, retraitPartielAutorise: true, typeImprimante: true } },
                supplements: { select: { id: true, libelle: true, montant: true } },
                qrCodes: { where: { actif: true }, select: { jeton: true } },
                vetements: {
                    orderBy: { code: 'asc' },
                    include: {
                        qrCodes: { where: { actif: true }, select: { jeton: true } },
                        typeVetement: { select: { nom: true } },
                        prestation: { select: { nom: true } },
                    },
                },
                paiements: {
                    orderBy: { payeLe: 'asc' },
                    include: { recuPar: { select: { matricule: true, nom: true, prenoms: true } } },
                },
                retraits: {
                    orderBy: { remisLe: 'asc' },
                    include: {
                        remisPar: { select: { matricule: true, nom: true, prenoms: true } },
                        vetements: { orderBy: { code: 'asc' }, select: { id: true, code: true, libelle: true, couleur: true } },
                        paiement: { select: { id: true, montant: true, moyen: true, montantRecu: true } },
                    },
                },
                reclamations: {
                    orderBy: { creeLe: 'desc' },
                    select: { id: true, type: true, statut: true, creeLe: true, vetement: { select: { code: true } } },
                },
            },
        });
        if (!c)
            throw new common_1.NotFoundException('Commande introuvable');
        if (!u.agenceIds.includes(c.agenceId))
            throw new common_1.ForbiddenException("Cette commande appartient à une agence à laquelle vous n'avez pas accès.");
        const evenements = await this.prisma.evenementProduction.findMany({
            where: { pressingId, vetement: { commandeId: id } },
            orderBy: { survenuLe: 'desc' },
            take: 200,
            include: {
                vetement: { select: { code: true } },
                utilisateur: { select: { matricule: true, nom: true, prenoms: true } },
            },
        });
        const impressions = await this.prisma.impression.groupBy({
            by: ['typeDocument'],
            where: { pressingId, commandeId: id, statut: 'IMPRIME' },
            _count: true,
        });
        const { qrCodes, vetements, client, ...reste } = c;
        return {
            ...reste,
            jeton: qrCodes[0]?.jeton ?? null,
            client: { ...client, telephoneMasque: (0, telephone_1.masquerTelephone)(client.telephone) },
            vetements: vetements.map(({ qrCodes: qr, ...v }) => ({ ...v, jeton: qr[0]?.jeton ?? null })),
            evenements,
            impressions: Object.fromEntries(impressions.map((i) => [i.typeDocument, i._count])),
        };
    }
    async resoudreQr(u, jeton) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const valeur = jeton.trim().toLowerCase();
        if (!/^[0-9a-f]{32}$/.test(valeur))
            throw new common_1.BadRequestException('QR Code non reconnu');
        const qr = await this.prisma.qrCode.findUnique({
            where: { jeton: valeur },
            include: {
                commande: { select: { id: true, numero: true, agenceId: true } },
                vetement: { select: { id: true, code: true, commande: { select: { id: true, numero: true, agenceId: true } } } },
            },
        });
        if (!qr || qr.pressingId !== pressingId)
            throw new common_1.NotFoundException('QR Code inconnu');
        if (!qr.actif)
            throw new common_1.BadRequestException('Ce QR Code a été désactivé (étiquette remplacée)');
        const commande = qr.commande ?? qr.vetement.commande;
        if (!u.agenceIds.includes(commande.agenceId))
            throw new common_1.ForbiddenException("Ce QR Code appartient à une agence à laquelle vous n'avez pas accès.");
        return {
            type: qr.type,
            commandeId: commande.id,
            numero: commande.numero,
            vetementId: qr.vetement?.id ?? null,
            codeVetement: qr.vetement?.code ?? null,
        };
    }
    async annuler(u, id, dto) {
        const pressingId = (0, utilisateur_connecte_1.exigerPressing)(u);
        const c = await this.prisma.commande.findFirst({ where: { id, pressingId }, include: { vetements: { select: { id: true, statut: true } } } });
        if (!c)
            throw new common_1.NotFoundException('Commande introuvable');
        (0, utilisateur_connecte_1.verifierAccesAgence)(u, c.agenceId);
        if (c.statut === constantes_1.STATUT_COMMANDE.CANCELLED)
            throw new common_1.BadRequestException('Commande déjà annulée');
        if (c.vetements.some((v) => v.statut !== constantes_1.STATUT_VETEMENT.RECEIVED)) {
            throw new common_1.BadRequestException('Des vêtements sont déjà en production : la commande ne peut plus être annulée');
        }
        if (Number(c.montantPaye) > 0) {
            throw new common_1.BadRequestException('Un paiement est enregistré : remboursez-le en caisse avant d’annuler la commande');
        }
        const maintenant = new Date();
        await this.prisma.$transaction([
            this.prisma.commande.update({
                where: { id },
                data: { statut: constantes_1.STATUT_COMMANDE.CANCELLED, annuleeLe: maintenant, motifAnnulation: dto.motif.trim() },
            }),
            this.prisma.vetement.updateMany({ where: { commandeId: id, pressingId }, data: { statut: constantes_1.STATUT_VETEMENT.CANCELLED, statutDepuis: maintenant } }),
            this.prisma.evenementProduction.createMany({
                data: c.vetements.map((v) => ({
                    pressingId, vetementId: v.id, utilisateurId: u.id, agenceId: c.agenceId,
                    ancienStatut: v.statut, nouveauStatut: constantes_1.STATUT_VETEMENT.CANCELLED, source: 'MANUEL', commentaire: `Annulation : ${dto.motif.trim()}`,
                })),
            }),
            this.prisma.qrCode.updateMany({
                where: { pressingId, OR: [{ commandeId: id }, { vetementId: { in: c.vetements.map((v) => v.id) } }] },
                data: { actif: false },
            }),
        ]);
        await this.audit.enregistrer({
            pressingId, utilisateurId: u.id, action: 'ANNULATION', entite: 'Commande', entiteId: id, details: { numero: c.numero, motif: dto.motif },
        });
        return this.detail(u, id);
    }
};
exports.CommandesService = CommandesService;
exports.CommandesService = CommandesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], CommandesService);
//# sourceMappingURL=commandes.service.js.map