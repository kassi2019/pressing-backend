import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
import { CommandesService } from '../commandes/commandes.service';
import { ImpressionsService } from '../commandes/commandes.module';
import { CloturerSessionDto, EncaisserDto, ModifierFondDto, OuvrirSessionDto, RechercheOperationsDto, RechercheSessionsDto, RembourserDto } from './caisse.dto';
export declare class CaisseService {
    private prisma;
    private audit;
    private commandes;
    private impressions;
    constructor(prisma: PrismaService, audit: AuditService, commandes: CommandesService, impressions: ImpressionsService);
    private superviseur;
    private commandeAccessible;
    encaisser(u: UtilisateurConnecte, commandeId: number, dto: EncaisserDto, cle?: string): Promise<{
        paiementId: number;
        deja: boolean;
        commande: {
            jeton: string;
            client: {
                telephoneMasque: string;
                id: number;
                telephone: string;
                nomComplet: string;
            };
            vetements: {
                jeton: string;
                typeVetement: {
                    nom: string;
                };
                prestation: {
                    nom: string;
                };
                pressingId: number;
                creeLe: Date;
                id: number;
                code: string;
                statut: string;
                modifieLe: Date;
                libelle: string;
                observations: string | null;
                circuit: string | null;
                commandeId: number;
                typeVetementId: number | null;
                prestationId: number | null;
                quantite: number;
                prixUnitaire: Prisma.Decimal;
                montantLigne: Prisma.Decimal;
                couleur: string | null;
                marque: string | null;
                taille: string | null;
                defauts: string | null;
                statutDepuis: Date;
                motifBlocage: string | null;
                emplacement: string | null;
                remisLe: Date | null;
                remisParId: number | null;
                retraitId: number | null;
            }[];
            evenements: ({
                utilisateur: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
                vetement: {
                    code: string;
                };
            } & {
                pressingId: number;
                utilisateurId: number;
                id: number;
                agenceId: number | null;
                ancienStatut: string | null;
                vetementId: number;
                nouveauStatut: string;
                source: string;
                commentaire: string | null;
                survenuLe: Date;
            })[];
            impressions: {
                [k: string]: number;
            };
            pressing: {
                nom: string;
                telephone: string;
                adresse: string;
                logoUrl: string;
                devise: string;
                retraitPartielAutorise: boolean;
                typeImprimante: string;
                enteteTicket: string;
                piedTicket: string;
                conditionsTicket: string;
            };
            agence: {
                id: number;
                code: string;
                nom: string;
                telephone: string;
                adresse: string;
                demiFeuilleDisponible: boolean;
            };
            supplements: {
                id: number;
                libelle: string;
                montant: Prisma.Decimal;
            }[];
            reclamations: {
                vetement: {
                    code: string;
                };
                creeLe: Date;
                id: number;
                statut: string;
                type: string;
            }[];
            retraits: ({
                paiement: {
                    id: number;
                    montant: Prisma.Decimal;
                    moyen: string;
                    montantRecu: Prisma.Decimal;
                };
                vetements: {
                    id: number;
                    code: string;
                    libelle: string;
                    couleur: string;
                }[];
                remisPar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
            } & {
                pressingId: number;
                id: number;
                agenceId: number;
                retireePar: string | null;
                commandeId: number;
                remisLe: Date;
                remisParId: number;
                paiementId: number | null;
                soldeRestant: Prisma.Decimal;
                motifCredit: string | null;
                mode: string;
            })[];
            creePar: {
                nom: string;
                matricule: string;
                prenoms: string;
            };
            paiements: ({
                recuPar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
            } & {
                pressingId: number;
                id: number;
                statut: string;
                motif: string | null;
                motifAnnulation: string | null;
                commandeId: number;
                sessionCaisseId: number | null;
                type: string;
                montant: Prisma.Decimal;
                moyen: string;
                reference: string | null;
                montantRecu: Prisma.Decimal | null;
                autoriseParId: number | null;
                recuParId: number;
                payeLe: Date;
                annuleLe: Date | null;
            })[];
            pressingId: number;
            creeLe: Date;
            id: number;
            statut: string;
            modifieLe: Date;
            agenceId: number;
            clientId: number;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date | null;
            priorite: string;
            sousTotal: Prisma.Decimal;
            montantSupplements: Prisma.Decimal;
            montantRemise: Prisma.Decimal;
            motifRemise: string | null;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            observations: string | null;
            retireePar: string | null;
            remiseLe: Date | null;
            annuleeLe: Date | null;
            motifAnnulation: string | null;
            creeParId: number;
        };
    }>;
    rembourser(u: UtilisateurConnecte, commandeId: number, dto: RembourserDto, cle?: string): Promise<{
        paiementId: number;
        deja: boolean;
        commande: {
            jeton: string;
            client: {
                telephoneMasque: string;
                id: number;
                telephone: string;
                nomComplet: string;
            };
            vetements: {
                jeton: string;
                typeVetement: {
                    nom: string;
                };
                prestation: {
                    nom: string;
                };
                pressingId: number;
                creeLe: Date;
                id: number;
                code: string;
                statut: string;
                modifieLe: Date;
                libelle: string;
                observations: string | null;
                circuit: string | null;
                commandeId: number;
                typeVetementId: number | null;
                prestationId: number | null;
                quantite: number;
                prixUnitaire: Prisma.Decimal;
                montantLigne: Prisma.Decimal;
                couleur: string | null;
                marque: string | null;
                taille: string | null;
                defauts: string | null;
                statutDepuis: Date;
                motifBlocage: string | null;
                emplacement: string | null;
                remisLe: Date | null;
                remisParId: number | null;
                retraitId: number | null;
            }[];
            evenements: ({
                utilisateur: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
                vetement: {
                    code: string;
                };
            } & {
                pressingId: number;
                utilisateurId: number;
                id: number;
                agenceId: number | null;
                ancienStatut: string | null;
                vetementId: number;
                nouveauStatut: string;
                source: string;
                commentaire: string | null;
                survenuLe: Date;
            })[];
            impressions: {
                [k: string]: number;
            };
            pressing: {
                nom: string;
                telephone: string;
                adresse: string;
                logoUrl: string;
                devise: string;
                retraitPartielAutorise: boolean;
                typeImprimante: string;
                enteteTicket: string;
                piedTicket: string;
                conditionsTicket: string;
            };
            agence: {
                id: number;
                code: string;
                nom: string;
                telephone: string;
                adresse: string;
                demiFeuilleDisponible: boolean;
            };
            supplements: {
                id: number;
                libelle: string;
                montant: Prisma.Decimal;
            }[];
            reclamations: {
                vetement: {
                    code: string;
                };
                creeLe: Date;
                id: number;
                statut: string;
                type: string;
            }[];
            retraits: ({
                paiement: {
                    id: number;
                    montant: Prisma.Decimal;
                    moyen: string;
                    montantRecu: Prisma.Decimal;
                };
                vetements: {
                    id: number;
                    code: string;
                    libelle: string;
                    couleur: string;
                }[];
                remisPar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
            } & {
                pressingId: number;
                id: number;
                agenceId: number;
                retireePar: string | null;
                commandeId: number;
                remisLe: Date;
                remisParId: number;
                paiementId: number | null;
                soldeRestant: Prisma.Decimal;
                motifCredit: string | null;
                mode: string;
            })[];
            creePar: {
                nom: string;
                matricule: string;
                prenoms: string;
            };
            paiements: ({
                recuPar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
            } & {
                pressingId: number;
                id: number;
                statut: string;
                motif: string | null;
                motifAnnulation: string | null;
                commandeId: number;
                sessionCaisseId: number | null;
                type: string;
                montant: Prisma.Decimal;
                moyen: string;
                reference: string | null;
                montantRecu: Prisma.Decimal | null;
                autoriseParId: number | null;
                recuParId: number;
                payeLe: Date;
                annuleLe: Date | null;
            })[];
            pressingId: number;
            creeLe: Date;
            id: number;
            statut: string;
            modifieLe: Date;
            agenceId: number;
            clientId: number;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date | null;
            priorite: string;
            sousTotal: Prisma.Decimal;
            montantSupplements: Prisma.Decimal;
            montantRemise: Prisma.Decimal;
            motifRemise: string | null;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            observations: string | null;
            retireePar: string | null;
            remiseLe: Date | null;
            annuleeLe: Date | null;
            motifAnnulation: string | null;
            creeParId: number;
        };
    }>;
    mesSessions(u: UtilisateurConnecte): Promise<{
        nbOperations: number;
        totaux: {
            parMoyen: Record<string, {
                encaisse: number;
                rembourse: number;
                net: number;
                nombre: number;
            }>;
            totalEncaisse: number;
            totalRembourse: number;
            totalNet: number;
            especesAttendues: number;
        };
        agence: {
            id: number;
            code: string;
            nom: string;
        };
        pressingId: number;
        utilisateurId: number;
        id: number;
        statut: string;
        agenceId: number;
        observations: string | null;
        clotureeLe: Date | null;
        ouverteLe: Date;
        fondDeCaisse: Prisma.Decimal;
        montantAttendu: Prisma.Decimal | null;
        montantCompte: Prisma.Decimal | null;
    }[]>;
    ouvrir(u: UtilisateurConnecte, dto: OuvrirSessionDto): Promise<any>;
    modifierFond(u: UtilisateurConnecte, id: number, dto: ModifierFondDto): Promise<{
        pressingId: number;
        utilisateurId: number;
        id: number;
        statut: string;
        agenceId: number;
        observations: string | null;
        clotureeLe: Date | null;
        ouverteLe: Date;
        fondDeCaisse: Prisma.Decimal;
        montantAttendu: Prisma.Decimal | null;
        montantCompte: Prisma.Decimal | null;
    }>;
    private sessionAccessible;
    rapport(u: UtilisateurConnecte, id: number): Promise<{
        totaux: {
            parMoyen: Record<string, {
                encaisse: number;
                rembourse: number;
                net: number;
                nombre: number;
            }>;
            totalEncaisse: number;
            totalRembourse: number;
            totalNet: number;
            especesAttendues: number;
        };
        montantAttendu: number;
        ecart: number;
        modifiable: boolean;
        pressing: {
            nom: string;
            telephone: string;
            logoUrl: string;
            devise: string;
            enteteTicket: string;
        };
        agence: {
            id: number;
            code: string;
            nom: string;
            telephone: string;
            adresse: string;
        };
        utilisateur: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        paiements: ({
            commande: {
                client: {
                    nomComplet: string;
                };
                id: number;
                numero: string;
            };
        } & {
            pressingId: number;
            id: number;
            statut: string;
            motif: string | null;
            motifAnnulation: string | null;
            commandeId: number;
            sessionCaisseId: number | null;
            type: string;
            montant: Prisma.Decimal;
            moyen: string;
            reference: string | null;
            montantRecu: Prisma.Decimal | null;
            autoriseParId: number | null;
            recuParId: number;
            payeLe: Date;
            annuleLe: Date | null;
        })[];
        pressingId: number;
        utilisateurId: number;
        id: number;
        statut: string;
        agenceId: number;
        observations: string | null;
        clotureeLe: Date | null;
        ouverteLe: Date;
        fondDeCaisse: Prisma.Decimal;
        montantCompte: Prisma.Decimal | null;
    }>;
    cloturer(u: UtilisateurConnecte, id: number, dto: CloturerSessionDto): Promise<{
        totaux: {
            parMoyen: Record<string, {
                encaisse: number;
                rembourse: number;
                net: number;
                nombre: number;
            }>;
            totalEncaisse: number;
            totalRembourse: number;
            totalNet: number;
            especesAttendues: number;
        };
        montantAttendu: number;
        ecart: number;
        modifiable: boolean;
        pressing: {
            nom: string;
            telephone: string;
            logoUrl: string;
            devise: string;
            enteteTicket: string;
        };
        agence: {
            id: number;
            code: string;
            nom: string;
            telephone: string;
            adresse: string;
        };
        utilisateur: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        paiements: ({
            commande: {
                client: {
                    nomComplet: string;
                };
                id: number;
                numero: string;
            };
        } & {
            pressingId: number;
            id: number;
            statut: string;
            motif: string | null;
            motifAnnulation: string | null;
            commandeId: number;
            sessionCaisseId: number | null;
            type: string;
            montant: Prisma.Decimal;
            moyen: string;
            reference: string | null;
            montantRecu: Prisma.Decimal | null;
            autoriseParId: number | null;
            recuParId: number;
            payeLe: Date;
            annuleLe: Date | null;
        })[];
        pressingId: number;
        utilisateurId: number;
        id: number;
        statut: string;
        agenceId: number;
        observations: string | null;
        clotureeLe: Date | null;
        ouverteLe: Date;
        fondDeCaisse: Prisma.Decimal;
        montantCompte: Prisma.Decimal | null;
    }>;
    lister(u: UtilisateurConnecte, f: RechercheSessionsDto): Promise<{
        elements: {
            totalNet: number;
            nbOperations: number;
            montantAttendu: number;
            ecart: number;
            agence: {
                id: number;
                nom: string;
            };
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
            pressingId: number;
            utilisateurId: number;
            id: number;
            statut: string;
            agenceId: number;
            observations: string | null;
            clotureeLe: Date | null;
            ouverteLe: Date;
            fondDeCaisse: Prisma.Decimal;
            montantCompte: Prisma.Decimal | null;
        }[];
        total: number;
        page: number;
        taille: number;
    }>;
    operations(u: UtilisateurConnecte, f: RechercheOperationsDto): Promise<{
        elements: ({
            commande: {
                agence: {
                    nom: string;
                };
                client: {
                    nomComplet: string;
                };
                id: number;
                numero: string;
            };
            recuPar: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        } & {
            pressingId: number;
            id: number;
            statut: string;
            motif: string | null;
            motifAnnulation: string | null;
            commandeId: number;
            sessionCaisseId: number | null;
            type: string;
            montant: Prisma.Decimal;
            moyen: string;
            reference: string | null;
            montantRecu: Prisma.Decimal | null;
            autoriseParId: number | null;
            recuParId: number;
            payeLe: Date;
            annuleLe: Date | null;
        })[];
        total: number;
        page: number;
        taille: number;
        totaux: {
            encaisse: number;
            rembourse: number;
            net: number;
        };
    }>;
    imprimerCloture(u: UtilisateurConnecte, id: number): Promise<{
        impression: {
            duplicata: boolean;
            creeLe: Date;
            id: number;
            typeDocument: string;
            referenceId: string;
            numeroCopie: number;
        };
        session: {
            totaux: {
                parMoyen: Record<string, {
                    encaisse: number;
                    rembourse: number;
                    net: number;
                    nombre: number;
                }>;
                totalEncaisse: number;
                totalRembourse: number;
                totalNet: number;
                especesAttendues: number;
            };
            montantAttendu: number;
            ecart: number;
            modifiable: boolean;
            pressing: {
                nom: string;
                telephone: string;
                logoUrl: string;
                devise: string;
                enteteTicket: string;
            };
            agence: {
                id: number;
                code: string;
                nom: string;
                telephone: string;
                adresse: string;
            };
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
            paiements: ({
                commande: {
                    client: {
                        nomComplet: string;
                    };
                    id: number;
                    numero: string;
                };
            } & {
                pressingId: number;
                id: number;
                statut: string;
                motif: string | null;
                motifAnnulation: string | null;
                commandeId: number;
                sessionCaisseId: number | null;
                type: string;
                montant: Prisma.Decimal;
                moyen: string;
                reference: string | null;
                montantRecu: Prisma.Decimal | null;
                autoriseParId: number | null;
                recuParId: number;
                payeLe: Date;
                annuleLe: Date | null;
            })[];
            pressingId: number;
            utilisateurId: number;
            id: number;
            statut: string;
            agenceId: number;
            observations: string | null;
            clotureeLe: Date | null;
            ouverteLe: Date;
            fondDeCaisse: Prisma.Decimal;
            montantCompte: Prisma.Decimal | null;
        };
    }>;
}
export declare class PaiementsController {
    private service;
    constructor(service: CaisseService);
    encaisser(id: number, dto: EncaisserDto, u: UtilisateurConnecte, cle?: string): Promise<import("../common/reponse").ReponseAvecMessage<{
        paiementId: number;
        deja: boolean;
        commande: {
            jeton: string;
            client: {
                telephoneMasque: string;
                id: number;
                telephone: string;
                nomComplet: string;
            };
            vetements: {
                jeton: string;
                typeVetement: {
                    nom: string;
                };
                prestation: {
                    nom: string;
                };
                pressingId: number;
                creeLe: Date;
                id: number;
                code: string;
                statut: string;
                modifieLe: Date;
                libelle: string;
                observations: string | null;
                circuit: string | null;
                commandeId: number;
                typeVetementId: number | null;
                prestationId: number | null;
                quantite: number;
                prixUnitaire: Prisma.Decimal;
                montantLigne: Prisma.Decimal;
                couleur: string | null;
                marque: string | null;
                taille: string | null;
                defauts: string | null;
                statutDepuis: Date;
                motifBlocage: string | null;
                emplacement: string | null;
                remisLe: Date | null;
                remisParId: number | null;
                retraitId: number | null;
            }[];
            evenements: ({
                utilisateur: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
                vetement: {
                    code: string;
                };
            } & {
                pressingId: number;
                utilisateurId: number;
                id: number;
                agenceId: number | null;
                ancienStatut: string | null;
                vetementId: number;
                nouveauStatut: string;
                source: string;
                commentaire: string | null;
                survenuLe: Date;
            })[];
            impressions: {
                [k: string]: number;
            };
            pressing: {
                nom: string;
                telephone: string;
                adresse: string;
                logoUrl: string;
                devise: string;
                retraitPartielAutorise: boolean;
                typeImprimante: string;
                enteteTicket: string;
                piedTicket: string;
                conditionsTicket: string;
            };
            agence: {
                id: number;
                code: string;
                nom: string;
                telephone: string;
                adresse: string;
                demiFeuilleDisponible: boolean;
            };
            supplements: {
                id: number;
                libelle: string;
                montant: Prisma.Decimal;
            }[];
            reclamations: {
                vetement: {
                    code: string;
                };
                creeLe: Date;
                id: number;
                statut: string;
                type: string;
            }[];
            retraits: ({
                paiement: {
                    id: number;
                    montant: Prisma.Decimal;
                    moyen: string;
                    montantRecu: Prisma.Decimal;
                };
                vetements: {
                    id: number;
                    code: string;
                    libelle: string;
                    couleur: string;
                }[];
                remisPar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
            } & {
                pressingId: number;
                id: number;
                agenceId: number;
                retireePar: string | null;
                commandeId: number;
                remisLe: Date;
                remisParId: number;
                paiementId: number | null;
                soldeRestant: Prisma.Decimal;
                motifCredit: string | null;
                mode: string;
            })[];
            creePar: {
                nom: string;
                matricule: string;
                prenoms: string;
            };
            paiements: ({
                recuPar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
            } & {
                pressingId: number;
                id: number;
                statut: string;
                motif: string | null;
                motifAnnulation: string | null;
                commandeId: number;
                sessionCaisseId: number | null;
                type: string;
                montant: Prisma.Decimal;
                moyen: string;
                reference: string | null;
                montantRecu: Prisma.Decimal | null;
                autoriseParId: number | null;
                recuParId: number;
                payeLe: Date;
                annuleLe: Date | null;
            })[];
            pressingId: number;
            creeLe: Date;
            id: number;
            statut: string;
            modifieLe: Date;
            agenceId: number;
            clientId: number;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date | null;
            priorite: string;
            sousTotal: Prisma.Decimal;
            montantSupplements: Prisma.Decimal;
            montantRemise: Prisma.Decimal;
            motifRemise: string | null;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            observations: string | null;
            retireePar: string | null;
            remiseLe: Date | null;
            annuleeLe: Date | null;
            motifAnnulation: string | null;
            creeParId: number;
        };
    }>>;
    rembourser(id: number, dto: RembourserDto, u: UtilisateurConnecte, cle?: string): Promise<import("../common/reponse").ReponseAvecMessage<{
        paiementId: number;
        deja: boolean;
        commande: {
            jeton: string;
            client: {
                telephoneMasque: string;
                id: number;
                telephone: string;
                nomComplet: string;
            };
            vetements: {
                jeton: string;
                typeVetement: {
                    nom: string;
                };
                prestation: {
                    nom: string;
                };
                pressingId: number;
                creeLe: Date;
                id: number;
                code: string;
                statut: string;
                modifieLe: Date;
                libelle: string;
                observations: string | null;
                circuit: string | null;
                commandeId: number;
                typeVetementId: number | null;
                prestationId: number | null;
                quantite: number;
                prixUnitaire: Prisma.Decimal;
                montantLigne: Prisma.Decimal;
                couleur: string | null;
                marque: string | null;
                taille: string | null;
                defauts: string | null;
                statutDepuis: Date;
                motifBlocage: string | null;
                emplacement: string | null;
                remisLe: Date | null;
                remisParId: number | null;
                retraitId: number | null;
            }[];
            evenements: ({
                utilisateur: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
                vetement: {
                    code: string;
                };
            } & {
                pressingId: number;
                utilisateurId: number;
                id: number;
                agenceId: number | null;
                ancienStatut: string | null;
                vetementId: number;
                nouveauStatut: string;
                source: string;
                commentaire: string | null;
                survenuLe: Date;
            })[];
            impressions: {
                [k: string]: number;
            };
            pressing: {
                nom: string;
                telephone: string;
                adresse: string;
                logoUrl: string;
                devise: string;
                retraitPartielAutorise: boolean;
                typeImprimante: string;
                enteteTicket: string;
                piedTicket: string;
                conditionsTicket: string;
            };
            agence: {
                id: number;
                code: string;
                nom: string;
                telephone: string;
                adresse: string;
                demiFeuilleDisponible: boolean;
            };
            supplements: {
                id: number;
                libelle: string;
                montant: Prisma.Decimal;
            }[];
            reclamations: {
                vetement: {
                    code: string;
                };
                creeLe: Date;
                id: number;
                statut: string;
                type: string;
            }[];
            retraits: ({
                paiement: {
                    id: number;
                    montant: Prisma.Decimal;
                    moyen: string;
                    montantRecu: Prisma.Decimal;
                };
                vetements: {
                    id: number;
                    code: string;
                    libelle: string;
                    couleur: string;
                }[];
                remisPar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
            } & {
                pressingId: number;
                id: number;
                agenceId: number;
                retireePar: string | null;
                commandeId: number;
                remisLe: Date;
                remisParId: number;
                paiementId: number | null;
                soldeRestant: Prisma.Decimal;
                motifCredit: string | null;
                mode: string;
            })[];
            creePar: {
                nom: string;
                matricule: string;
                prenoms: string;
            };
            paiements: ({
                recuPar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
            } & {
                pressingId: number;
                id: number;
                statut: string;
                motif: string | null;
                motifAnnulation: string | null;
                commandeId: number;
                sessionCaisseId: number | null;
                type: string;
                montant: Prisma.Decimal;
                moyen: string;
                reference: string | null;
                montantRecu: Prisma.Decimal | null;
                autoriseParId: number | null;
                recuParId: number;
                payeLe: Date;
                annuleLe: Date | null;
            })[];
            pressingId: number;
            creeLe: Date;
            id: number;
            statut: string;
            modifieLe: Date;
            agenceId: number;
            clientId: number;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date | null;
            priorite: string;
            sousTotal: Prisma.Decimal;
            montantSupplements: Prisma.Decimal;
            montantRemise: Prisma.Decimal;
            motifRemise: string | null;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            observations: string | null;
            retireePar: string | null;
            remiseLe: Date | null;
            annuleeLe: Date | null;
            motifAnnulation: string | null;
            creeParId: number;
        };
    }>>;
}
export declare class CaisseController {
    private service;
    constructor(service: CaisseService);
    mesSessions(u: UtilisateurConnecte): Promise<{
        nbOperations: number;
        totaux: {
            parMoyen: Record<string, {
                encaisse: number;
                rembourse: number;
                net: number;
                nombre: number;
            }>;
            totalEncaisse: number;
            totalRembourse: number;
            totalNet: number;
            especesAttendues: number;
        };
        agence: {
            id: number;
            code: string;
            nom: string;
        };
        pressingId: number;
        utilisateurId: number;
        id: number;
        statut: string;
        agenceId: number;
        observations: string | null;
        clotureeLe: Date | null;
        ouverteLe: Date;
        fondDeCaisse: Prisma.Decimal;
        montantAttendu: Prisma.Decimal | null;
        montantCompte: Prisma.Decimal | null;
    }[]>;
    ouvrir(dto: OuvrirSessionDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<any>>;
    modifierFond(id: number, dto: ModifierFondDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        pressingId: number;
        utilisateurId: number;
        id: number;
        statut: string;
        agenceId: number;
        observations: string | null;
        clotureeLe: Date | null;
        ouverteLe: Date;
        fondDeCaisse: Prisma.Decimal;
        montantAttendu: Prisma.Decimal | null;
        montantCompte: Prisma.Decimal | null;
    }>>;
    lister(f: RechercheSessionsDto, u: UtilisateurConnecte): Promise<{
        elements: {
            totalNet: number;
            nbOperations: number;
            montantAttendu: number;
            ecart: number;
            agence: {
                id: number;
                nom: string;
            };
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
            pressingId: number;
            utilisateurId: number;
            id: number;
            statut: string;
            agenceId: number;
            observations: string | null;
            clotureeLe: Date | null;
            ouverteLe: Date;
            fondDeCaisse: Prisma.Decimal;
            montantCompte: Prisma.Decimal | null;
        }[];
        total: number;
        page: number;
        taille: number;
    }>;
    rapport(id: number, u: UtilisateurConnecte): Promise<{
        totaux: {
            parMoyen: Record<string, {
                encaisse: number;
                rembourse: number;
                net: number;
                nombre: number;
            }>;
            totalEncaisse: number;
            totalRembourse: number;
            totalNet: number;
            especesAttendues: number;
        };
        montantAttendu: number;
        ecart: number;
        modifiable: boolean;
        pressing: {
            nom: string;
            telephone: string;
            logoUrl: string;
            devise: string;
            enteteTicket: string;
        };
        agence: {
            id: number;
            code: string;
            nom: string;
            telephone: string;
            adresse: string;
        };
        utilisateur: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        paiements: ({
            commande: {
                client: {
                    nomComplet: string;
                };
                id: number;
                numero: string;
            };
        } & {
            pressingId: number;
            id: number;
            statut: string;
            motif: string | null;
            motifAnnulation: string | null;
            commandeId: number;
            sessionCaisseId: number | null;
            type: string;
            montant: Prisma.Decimal;
            moyen: string;
            reference: string | null;
            montantRecu: Prisma.Decimal | null;
            autoriseParId: number | null;
            recuParId: number;
            payeLe: Date;
            annuleLe: Date | null;
        })[];
        pressingId: number;
        utilisateurId: number;
        id: number;
        statut: string;
        agenceId: number;
        observations: string | null;
        clotureeLe: Date | null;
        ouverteLe: Date;
        fondDeCaisse: Prisma.Decimal;
        montantCompte: Prisma.Decimal | null;
    }>;
    cloturer(id: number, dto: CloturerSessionDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        totaux: {
            parMoyen: Record<string, {
                encaisse: number;
                rembourse: number;
                net: number;
                nombre: number;
            }>;
            totalEncaisse: number;
            totalRembourse: number;
            totalNet: number;
            especesAttendues: number;
        };
        montantAttendu: number;
        ecart: number;
        modifiable: boolean;
        pressing: {
            nom: string;
            telephone: string;
            logoUrl: string;
            devise: string;
            enteteTicket: string;
        };
        agence: {
            id: number;
            code: string;
            nom: string;
            telephone: string;
            adresse: string;
        };
        utilisateur: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        paiements: ({
            commande: {
                client: {
                    nomComplet: string;
                };
                id: number;
                numero: string;
            };
        } & {
            pressingId: number;
            id: number;
            statut: string;
            motif: string | null;
            motifAnnulation: string | null;
            commandeId: number;
            sessionCaisseId: number | null;
            type: string;
            montant: Prisma.Decimal;
            moyen: string;
            reference: string | null;
            montantRecu: Prisma.Decimal | null;
            autoriseParId: number | null;
            recuParId: number;
            payeLe: Date;
            annuleLe: Date | null;
        })[];
        pressingId: number;
        utilisateurId: number;
        id: number;
        statut: string;
        agenceId: number;
        observations: string | null;
        clotureeLe: Date | null;
        ouverteLe: Date;
        fondDeCaisse: Prisma.Decimal;
        montantCompte: Prisma.Decimal | null;
    }>>;
    imprimer(id: number, u: UtilisateurConnecte): Promise<{
        impression: {
            duplicata: boolean;
            creeLe: Date;
            id: number;
            typeDocument: string;
            referenceId: string;
            numeroCopie: number;
        };
        session: {
            totaux: {
                parMoyen: Record<string, {
                    encaisse: number;
                    rembourse: number;
                    net: number;
                    nombre: number;
                }>;
                totalEncaisse: number;
                totalRembourse: number;
                totalNet: number;
                especesAttendues: number;
            };
            montantAttendu: number;
            ecart: number;
            modifiable: boolean;
            pressing: {
                nom: string;
                telephone: string;
                logoUrl: string;
                devise: string;
                enteteTicket: string;
            };
            agence: {
                id: number;
                code: string;
                nom: string;
                telephone: string;
                adresse: string;
            };
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
            paiements: ({
                commande: {
                    client: {
                        nomComplet: string;
                    };
                    id: number;
                    numero: string;
                };
            } & {
                pressingId: number;
                id: number;
                statut: string;
                motif: string | null;
                motifAnnulation: string | null;
                commandeId: number;
                sessionCaisseId: number | null;
                type: string;
                montant: Prisma.Decimal;
                moyen: string;
                reference: string | null;
                montantRecu: Prisma.Decimal | null;
                autoriseParId: number | null;
                recuParId: number;
                payeLe: Date;
                annuleLe: Date | null;
            })[];
            pressingId: number;
            utilisateurId: number;
            id: number;
            statut: string;
            agenceId: number;
            observations: string | null;
            clotureeLe: Date | null;
            ouverteLe: Date;
            fondDeCaisse: Prisma.Decimal;
            montantCompte: Prisma.Decimal | null;
        };
    }>;
    operations(f: RechercheOperationsDto, u: UtilisateurConnecte): Promise<{
        elements: ({
            commande: {
                agence: {
                    nom: string;
                };
                client: {
                    nomComplet: string;
                };
                id: number;
                numero: string;
            };
            recuPar: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        } & {
            pressingId: number;
            id: number;
            statut: string;
            motif: string | null;
            motifAnnulation: string | null;
            commandeId: number;
            sessionCaisseId: number | null;
            type: string;
            montant: Prisma.Decimal;
            moyen: string;
            reference: string | null;
            montantRecu: Prisma.Decimal | null;
            autoriseParId: number | null;
            recuParId: number;
            payeLe: Date;
            annuleLe: Date | null;
        })[];
        total: number;
        page: number;
        taille: number;
        totaux: {
            encaisse: number;
            rembourse: number;
            net: number;
        };
    }>;
}
export declare class CaisseModule {
}
