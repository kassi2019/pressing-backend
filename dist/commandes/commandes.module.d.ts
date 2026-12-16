import { PrismaService } from '../prisma/prisma.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
import { AnnulerCommandeDto, CreerCommandeDto, DemanderImpressionDto, RechercheCommandesDto, ResultatImpressionDto } from './commandes.dto';
import { CommandesService } from './commandes.service';
export declare class ImpressionsService {
    private prisma;
    private commandes;
    constructor(prisma: PrismaService, commandes: CommandesService);
    demander(u: UtilisateurConnecte, commandeId: number, dto: DemanderImpressionDto): Promise<{
        impression: {
            duplicata: boolean;
            creeLe: Date;
            id: number;
            typeDocument: string;
            referenceId: string;
            numeroCopie: number;
        };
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
                prixUnitaire: import("@prisma/client/runtime/library").Decimal;
                montantLigne: import("@prisma/client/runtime/library").Decimal;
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
                montant: import("@prisma/client/runtime/library").Decimal;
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
                    montant: import("@prisma/client/runtime/library").Decimal;
                    moyen: string;
                    montantRecu: import("@prisma/client/runtime/library").Decimal;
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
                soldeRestant: import("@prisma/client/runtime/library").Decimal;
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
                montant: import("@prisma/client/runtime/library").Decimal;
                moyen: string;
                reference: string | null;
                montantRecu: import("@prisma/client/runtime/library").Decimal | null;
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
            sousTotal: import("@prisma/client/runtime/library").Decimal;
            montantSupplements: import("@prisma/client/runtime/library").Decimal;
            montantRemise: import("@prisma/client/runtime/library").Decimal;
            motifRemise: string | null;
            montantTotal: import("@prisma/client/runtime/library").Decimal;
            montantPaye: import("@prisma/client/runtime/library").Decimal;
            solde: import("@prisma/client/runtime/library").Decimal;
            observations: string | null;
            retireePar: string | null;
            remiseLe: Date | null;
            annuleeLe: Date | null;
            motifAnnulation: string | null;
            creeParId: number;
        };
    }>;
    enregistrer(u: UtilisateurConnecte, doc: {
        commandeId: number | null;
        typeDocument: string;
        referenceId: string | null;
    }): Promise<{
        duplicata: boolean;
        creeLe: Date;
        id: number;
        typeDocument: string;
        referenceId: string;
        numeroCopie: number;
    }>;
    resultat(u: UtilisateurConnecte, id: number, dto: ResultatImpressionDto): Promise<{
        id: number;
        statut: string;
        numeroCopie: number;
    }>;
}
export declare class CommandesController {
    private service;
    private impressions;
    constructor(service: CommandesService, impressions: ImpressionsService);
    creer(dto: CreerCommandeDto, u: UtilisateurConnecte, cle?: string): Promise<import("../common/reponse").ReponseAvecMessage<{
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
            prixUnitaire: import("@prisma/client/runtime/library").Decimal;
            montantLigne: import("@prisma/client/runtime/library").Decimal;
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
            montant: import("@prisma/client/runtime/library").Decimal;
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
                montant: import("@prisma/client/runtime/library").Decimal;
                moyen: string;
                montantRecu: import("@prisma/client/runtime/library").Decimal;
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
            soldeRestant: import("@prisma/client/runtime/library").Decimal;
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
            montant: import("@prisma/client/runtime/library").Decimal;
            moyen: string;
            reference: string | null;
            montantRecu: import("@prisma/client/runtime/library").Decimal | null;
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
        sousTotal: import("@prisma/client/runtime/library").Decimal;
        montantSupplements: import("@prisma/client/runtime/library").Decimal;
        montantRemise: import("@prisma/client/runtime/library").Decimal;
        motifRemise: string | null;
        montantTotal: import("@prisma/client/runtime/library").Decimal;
        montantPaye: import("@prisma/client/runtime/library").Decimal;
        solde: import("@prisma/client/runtime/library").Decimal;
        observations: string | null;
        retireePar: string | null;
        remiseLe: Date | null;
        annuleeLe: Date | null;
        motifAnnulation: string | null;
        creeParId: number;
    }>>;
    rechercher(filtres: RechercheCommandesDto, u: UtilisateurConnecte): Promise<{
        elements: {
            vetementsPrets: number;
            agence: {
                id: number;
                nom: string;
            };
            client: {
                id: number;
                telephone: string;
                nomComplet: string;
            };
            id: number;
            statut: string;
            _count: {
                vetements: number;
            };
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date;
            priorite: string;
            montantTotal: import("@prisma/client/runtime/library").Decimal;
            montantPaye: import("@prisma/client/runtime/library").Decimal;
            solde: import("@prisma/client/runtime/library").Decimal;
        }[];
        total: number;
        page: number;
        taille: number;
    }>;
    detail(id: number, u: UtilisateurConnecte): Promise<{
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
            prixUnitaire: import("@prisma/client/runtime/library").Decimal;
            montantLigne: import("@prisma/client/runtime/library").Decimal;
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
            montant: import("@prisma/client/runtime/library").Decimal;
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
                montant: import("@prisma/client/runtime/library").Decimal;
                moyen: string;
                montantRecu: import("@prisma/client/runtime/library").Decimal;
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
            soldeRestant: import("@prisma/client/runtime/library").Decimal;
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
            montant: import("@prisma/client/runtime/library").Decimal;
            moyen: string;
            reference: string | null;
            montantRecu: import("@prisma/client/runtime/library").Decimal | null;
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
        sousTotal: import("@prisma/client/runtime/library").Decimal;
        montantSupplements: import("@prisma/client/runtime/library").Decimal;
        montantRemise: import("@prisma/client/runtime/library").Decimal;
        motifRemise: string | null;
        montantTotal: import("@prisma/client/runtime/library").Decimal;
        montantPaye: import("@prisma/client/runtime/library").Decimal;
        solde: import("@prisma/client/runtime/library").Decimal;
        observations: string | null;
        retireePar: string | null;
        remiseLe: Date | null;
        annuleeLe: Date | null;
        motifAnnulation: string | null;
        creeParId: number;
    }>;
    annuler(id: number, dto: AnnulerCommandeDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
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
            prixUnitaire: import("@prisma/client/runtime/library").Decimal;
            montantLigne: import("@prisma/client/runtime/library").Decimal;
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
            montant: import("@prisma/client/runtime/library").Decimal;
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
                montant: import("@prisma/client/runtime/library").Decimal;
                moyen: string;
                montantRecu: import("@prisma/client/runtime/library").Decimal;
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
            soldeRestant: import("@prisma/client/runtime/library").Decimal;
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
            montant: import("@prisma/client/runtime/library").Decimal;
            moyen: string;
            reference: string | null;
            montantRecu: import("@prisma/client/runtime/library").Decimal | null;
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
        sousTotal: import("@prisma/client/runtime/library").Decimal;
        montantSupplements: import("@prisma/client/runtime/library").Decimal;
        montantRemise: import("@prisma/client/runtime/library").Decimal;
        motifRemise: string | null;
        montantTotal: import("@prisma/client/runtime/library").Decimal;
        montantPaye: import("@prisma/client/runtime/library").Decimal;
        solde: import("@prisma/client/runtime/library").Decimal;
        observations: string | null;
        retireePar: string | null;
        remiseLe: Date | null;
        annuleeLe: Date | null;
        motifAnnulation: string | null;
        creeParId: number;
    }>>;
    demanderImpression(id: number, dto: DemanderImpressionDto, u: UtilisateurConnecte): Promise<{
        impression: {
            duplicata: boolean;
            creeLe: Date;
            id: number;
            typeDocument: string;
            referenceId: string;
            numeroCopie: number;
        };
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
                prixUnitaire: import("@prisma/client/runtime/library").Decimal;
                montantLigne: import("@prisma/client/runtime/library").Decimal;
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
                montant: import("@prisma/client/runtime/library").Decimal;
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
                    montant: import("@prisma/client/runtime/library").Decimal;
                    moyen: string;
                    montantRecu: import("@prisma/client/runtime/library").Decimal;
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
                soldeRestant: import("@prisma/client/runtime/library").Decimal;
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
                montant: import("@prisma/client/runtime/library").Decimal;
                moyen: string;
                reference: string | null;
                montantRecu: import("@prisma/client/runtime/library").Decimal | null;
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
            sousTotal: import("@prisma/client/runtime/library").Decimal;
            montantSupplements: import("@prisma/client/runtime/library").Decimal;
            montantRemise: import("@prisma/client/runtime/library").Decimal;
            motifRemise: string | null;
            montantTotal: import("@prisma/client/runtime/library").Decimal;
            montantPaye: import("@prisma/client/runtime/library").Decimal;
            solde: import("@prisma/client/runtime/library").Decimal;
            observations: string | null;
            retireePar: string | null;
            remiseLe: Date | null;
            annuleeLe: Date | null;
            motifAnnulation: string | null;
            creeParId: number;
        };
    }>;
}
export declare class ImpressionsController {
    private impressions;
    constructor(impressions: ImpressionsService);
    resultat(id: number, dto: ResultatImpressionDto, u: UtilisateurConnecte): Promise<{
        id: number;
        statut: string;
        numeroCopie: number;
    }>;
}
export declare class QrController {
    private service;
    constructor(service: CommandesService);
    resoudre(jeton: string, u: UtilisateurConnecte): Promise<{
        type: string;
        commandeId: number;
        numero: string;
        vetementId: number;
        codeVetement: string;
    }>;
}
export declare class CommandesModule {
}
