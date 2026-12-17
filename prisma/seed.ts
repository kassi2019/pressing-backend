/**
 * =============================================================================
 * DONNÉES INITIALES — npm run prisma:seed
 * =============================================================================
 * Peut être relancé sans risque (aucun doublon) :
 *   1. catalogue des permissions et rôles standards (src/common/permissions.ts) ;
 *   2. formules d'abonnement ;
 *   3. administrateur de la plateforme ADM-0001 ;
 *   4. pressing de démonstration « PSC » (seulement s'il n'existe pas) :
 *      2 agences, 5 utilisateurs (un par rôle), catalogue et tarifs.
 *
 * ⚠ Mots de passe de démonstration : à changer avant toute mise en production.
 * =============================================================================
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PERMISSIONS, ROLES_STANDARDS } from '../src/common/permissions';
import { conditionsFormule } from '../src/common/abonnement';

const prisma = new PrismaClient();

const MDP_ADMIN = 'Admin2026';
const MDP_DEMO = 'Pressing2026';

const CIRCUIT_COMPLET = 'SORTING,QUEUED,CLEANING,DRYING,IRONING,QUALITY_CHECK,PACKAGING';
const CIRCUIT_REPASSAGE = 'SORTING,QUEUED,IRONING,QUALITY_CHECK,PACKAGING';

async function permissionsEtRoles() {
  for (const p of Object.values(PERMISSIONS)) {
    await prisma.permission.upsert({
      where: { code: p.code },
      update: { libelle: p.libelle, module: p.module },
      create: p,
    });
  }
  const permissions = await prisma.permission.findMany();
  const idPermission = new Map(permissions.map((p) => [p.code, p.id]));

  for (const r of ROLES_STANDARDS) {
    const existant = await prisma.role.findFirst({ where: { pressingId: null, code: r.code } });
    const role = existant
      ? await prisma.role.update({ where: { id: existant.id }, data: { libelle: r.libelle, description: r.description, estSysteme: true } })
      : await prisma.role.create({ data: { code: r.code, libelle: r.libelle, description: r.description, estSysteme: true } });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: r.permissions.map((code) => ({ roleId: role.id, permissionId: idPermission.get(code)! })),
    });
  }
  console.log(`✔ ${permissions.length} permissions, ${ROLES_STANDARDS.length} rôles standards`);
}

async function formules() {
  // Forfaits de l'offre commerciale (courrier pressing/Offre_commerciale_PRESSING_SMART_CI.docx) :
  // frais d'acquisition + abonnement tous les 2 mois. Fonctionnalités : common/fonctionnalites.ts
  const business = 'TABLEAU_DE_BORD,RAPPORTS,RECLAMATIONS';
  const liste = [
    { code: 'STARTER', libelle: 'Starter', fraisAcquisition: 150000, prixAbonnement: 15000, dureeMois: 2, fonctionnalites: '', maxAgences: 1, maxUtilisateurs: null, maxCommandesParMois: null },
    { code: 'BUSINESS', libelle: 'Business', fraisAcquisition: 200000, prixAbonnement: 25000, dureeMois: 2, fonctionnalites: business, maxAgences: 1, maxUtilisateurs: null, maxCommandesParMois: null },
    { code: 'PREMIUM', libelle: 'Premium', fraisAcquisition: 300000, prixAbonnement: 40000, dureeMois: 2, fonctionnalites: `${business},LIVRAISONS`, maxAgences: null, maxUtilisateurs: null, maxCommandesParMois: null },
    // Offre de lancement recommandée : 150 000 F puis 25 000 F tous les 2 mois
    { code: 'LANCEMENT', libelle: 'Offre de lancement', fraisAcquisition: 150000, prixAbonnement: 25000, dureeMois: 2, fonctionnalites: business, maxAgences: 1, maxUtilisateurs: null, maxCommandesParMois: null },
  ];
  for (const f of liste) {
    // Créées si absentes ; jamais écrasées (l'administrateur les modifie depuis l'application)
    await prisma.formuleAbonnement.upsert({ where: { code: f.code }, update: {}, create: f });
  }
  console.log(`✔ ${liste.length} formules d'abonnement`);
}

async function adminPlateforme() {
  const existe = await prisma.utilisateur.findUnique({ where: { matricule: 'ADM-0001' } });
  if (existe) return console.log('• Administrateur ADM-0001 déjà présent');
  await prisma.utilisateur.create({
    data: {
      matricule: 'ADM-0001',
      nom: 'Administrateur',
      estAdminPlateforme: true,
      doitChangerMdp: false,
      motDePasseHash: await bcrypt.hash(MDP_ADMIN, 10),
    },
  });
  console.log(`✔ Administrateur plateforme : ADM-0001 / ${MDP_ADMIN}`);
}

async function pressingDemo() {
  if (await prisma.pressing.findUnique({ where: { code: 'PSC' } })) {
    return console.log('• Pressing de démonstration PSC déjà présent');
  }
  const formule = await prisma.formuleAbonnement.findUniqueOrThrow({ where: { code: 'PREMIUM' } }); // plusieurs agences
  const roles = new Map((await prisma.role.findMany({ where: { pressingId: null } })).map((r) => [r.code, r.id]));
  const hash = await bcrypt.hash(MDP_DEMO, 10);

  await prisma.$transaction(async (tx) => {
    const p = await tx.pressing.create({
      data: {
        code: 'PSC',
        nom: 'Pressing Smart Démo',
        raisonSociale: 'PRESSING SMART CI SARL',
        telephone: '+225 07 00 00 00 00',
        adresse: 'Abidjan, Côte d’Ivoire',
        piedTicket: 'Conservez ce ticket pour le retrait. MERCI !',
      },
    });
    await tx.abonnement.create({ data: { pressingId: p.id, formuleId: formule.id, ...conditionsFormule(formule), fraisAcquisition: formule.fraisAcquisition, debutLe: new Date() } });

    const marcory = await tx.agence.create({
      data: { pressingId: p.id, code: 'MAR', nom: 'Marcory', adresse: 'Marcory Zone 4', telephone: '+225 07 00 00 00 01', horaires: 'Lun-Sam 7h30-19h30' },
    });
    const cocody = await tx.agence.create({
      data: { pressingId: p.id, code: 'COC', nom: 'Cocody', adresse: 'Cocody Angré', telephone: '+225 07 00 00 00 02', horaires: 'Lun-Sam 8h-19h' },
    });

    const personnel = [
      { nom: 'Kouassi', prenoms: 'Aya', role: 'GERANT', agences: [], remise: 100 },
      { nom: 'Koné', prenoms: 'Mariam', role: 'RECEPTIONNISTE', agences: [marcory.id], remise: 10 },
      { nom: 'Traoré', prenoms: 'Ibrahim', role: 'PRODUCTION', agences: [marcory.id, cocody.id], remise: 0 },
      { nom: 'Yao', prenoms: 'Serge', role: 'CAISSIER', agences: [marcory.id], remise: 0 },
      { nom: 'Bamba', prenoms: 'Moussa', role: 'LIVREUR', agences: [marcory.id, cocody.id], remise: 0 },
    ];
    let numero = 0;
    for (const pers of personnel) {
      numero += 1;
      await tx.utilisateur.create({
        data: {
          pressingId: p.id,
          matricule: `PSC-${String(numero).padStart(4, '0')}`,
          nom: pers.nom,
          prenoms: pers.prenoms,
          motDePasseHash: hash,
          doitChangerMdp: false,
          remiseMaxPct: pers.remise,
          utilisateursRoles: { create: { roleId: roles.get(pers.role)!, pressingId: p.id } },
          utilisateursAgences: { create: pers.agences.map((agenceId) => ({ agenceId, pressingId: p.id })) },
        },
      });
    }
    await tx.pressing.update({ where: { id: p.id }, data: { dernierMatricule: numero } });

    // Catalogue
    const types = ['Chemise', 'Pantalon', 'Costume', 'Veste', 'Robe', 'Boubou / pagne', 'Drap', 'Couette', 'Rideau'];
    const idsTypes: Record<string, number> = {};
    for (const [i, nom] of types.entries()) {
      const categorie = ['Drap', 'Couette'].includes(nom) ? 'LINGE_MAISON' : nom === 'Rideau' ? 'AMEUBLEMENT' : 'VETEMENT';
      idsTypes[nom] = (await tx.typeVetement.create({ data: { pressingId: p.id, nom, categorie, ordre: i } })).id;
    }
    const prestations = [
      { nom: 'Lavage + repassage', dureeDefautHeures: 48, circuit: CIRCUIT_COMPLET },
      { nom: 'Repassage seul', dureeDefautHeures: 24, circuit: CIRCUIT_REPASSAGE },
      { nom: 'Nettoyage à sec', dureeDefautHeures: 72, circuit: CIRCUIT_COMPLET },
      { nom: 'Détachage', dureeDefautHeures: 72, circuit: CIRCUIT_COMPLET },
    ];
    const idsPrestations: Record<string, number> = {};
    for (const pr of prestations) {
      idsPrestations[pr.nom] = (await tx.prestation.create({ data: { pressingId: p.id, ...pr } })).id;
    }
    // Prix en FCFA : [type, prestation, prix]
    const grille: [string, string, number][] = [
      ['Chemise', 'Lavage + repassage', 1000], ['Chemise', 'Repassage seul', 500],
      ['Pantalon', 'Lavage + repassage', 1000], ['Pantalon', 'Repassage seul', 500],
      ['Costume', 'Nettoyage à sec', 3000], ['Veste', 'Nettoyage à sec', 2000],
      ['Robe', 'Lavage + repassage', 1500], ['Robe', 'Nettoyage à sec', 2500],
      ['Boubou / pagne', 'Lavage + repassage', 1500],
      ['Drap', 'Lavage + repassage', 1500], ['Couette', 'Lavage + repassage', 5000],
      ['Rideau', 'Lavage + repassage', 3000], ['Chemise', 'Détachage', 1500],
    ];
    await tx.tarif.createMany({
      data: grille.map(([type, prestation, prix]) => ({
        pressingId: p.id,
        typeVetementId: idsTypes[type],
        prestationId: idsPrestations[prestation],
        prix,
      })),
    });
    await tx.supplement.createMany({
      data: [
        { pressingId: p.id, nom: 'Urgence (express)', type: 'POURCENTAGE', valeur: 50 },
        { pressingId: p.id, nom: 'Détachage spécial', type: 'MONTANT', valeur: 1000 },
        { pressingId: p.id, nom: 'Emballage', type: 'MONTANT', valeur: 200 },
        { pressingId: p.id, nom: 'Livraison', type: 'MONTANT', valeur: 1000 },
      ],
    });
  });
  console.log(`✔ Pressing de démonstration PSC : matricules PSC-0001 (gérant) à PSC-0005 / ${MDP_DEMO}`);
}

async function main() {
  await permissionsEtRoles();
  await formules();
  await adminPlateforme();
  await pressingDemo();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
