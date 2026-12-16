import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
import { AnnulerCommandeDto, CreerCommandeDto, RechercheCommandesDto } from './commandes.dto';
export declare class CommandesService {
    private prisma;
    private audit;
    constructor(prisma: PrismaService, audit: AuditService);
    creer(u: UtilisateurConnecte, dto: CreerCommandeDto, cleIdempotence?: string): Promise<{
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
        dejaCreee: boolean;
    }>;
    private calculerLignes;
    private verifierRemise;
    private delaiHeures;
    private prochainNumero;
    private cleValide;
    rechercher(u: UtilisateurConnecte, f: RechercheCommandesDto): Promise<{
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
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
        }[];
        total: number;
        page: number;
        taille: number;
    }>;
    detail(u: UtilisateurConnecte, id: number): Promise<{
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
    }>;
    resoudreQr(u: UtilisateurConnecte, jeton: string): Promise<{
        type: string;
        commandeId: number;
        numero: string;
        vetementId: number;
        codeVetement: string;
    }>;
    annuler(u: UtilisateurConnecte, id: number, dto: AnnulerCommandeDto): Promise<{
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
    }>;
}
