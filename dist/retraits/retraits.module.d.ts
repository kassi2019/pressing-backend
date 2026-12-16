import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
import { CommandesService } from '../commandes/commandes.service';
import { EncaisserDto } from '../caisse/caisse.dto';
export declare class ConfirmerRetraitDto {
    vetementIds: number[];
    retireePar?: string;
    paiement?: EncaisserDto;
    motifCredit?: string;
}
export declare class RetraitsService {
    private prisma;
    private audit;
    private commandes;
    constructor(prisma: PrismaService, audit: AuditService, commandes: CommandesService);
    confirmer(u: UtilisateurConnecte, commandeId: number, dto: ConfirmerRetraitDto, cle?: string): Promise<{
        retraitId: number;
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
export declare class RetraitsController {
    private service;
    constructor(service: RetraitsService);
    confirmer(id: number, dto: ConfirmerRetraitDto, u: UtilisateurConnecte, cle?: string): Promise<import("../common/reponse").ReponseAvecMessage<{
        retraitId: number;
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
    }>>;
}
export declare class RetraitsModule {
}
