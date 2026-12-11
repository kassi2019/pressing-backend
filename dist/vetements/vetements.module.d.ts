import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class FiltresAtelierDto {
    agenceId?: number;
    prestationId?: number;
    priorite?: string;
    recherche?: string;
}
export declare class ChangerStatutDto {
    nouveauStatut: string;
    commentaire?: string;
    source?: string;
    emplacement?: string;
}
export declare class ModifierVetementDto {
    emplacement?: string;
}
export declare class VetementsService {
    private prisma;
    private audit;
    constructor(prisma: PrismaService, audit: AuditService);
    atelier(u: UtilisateurConnecte, f: FiltresAtelierDto): Promise<{
        colonnes: {
            statut: "RECEIVED" | "SORTING" | "QUEUED" | "CLEANING" | "DRYING" | "IRONING" | "QUALITY_CHECK" | "PACKAGING" | "READY" | "ON_HOLD";
            total: number;
            vetements: {
                etapeSuivante: string;
                statutAvantBlocage: string;
                prestation: {
                    nom: string;
                };
                commande: {
                    agence: {
                        nom: string;
                    };
                    id: number;
                    numero: string;
                    retraitPrevuLe: Date;
                    priorite: string;
                };
                id: number;
                code: string;
                statut: string;
                libelle: string;
                couleur: string;
                statutDepuis: Date;
                motifBlocage: string;
                emplacement: string;
            }[];
        }[];
    }>;
    private statutsAvantBlocage;
    private charger;
    fiche(u: UtilisateurConnecte, id: number): Promise<{
        circuit: string;
        jeton: string;
        etapes: string[];
        etapeSuivante: string;
        statutAvantBlocage: string;
        modifiable: boolean;
        typeVetement: {
            nom: string;
        };
        prestation: {
            nom: string;
        };
        commande: {
            agence: {
                id: number;
                nom: string;
            };
            client: {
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
            observations: string;
        };
        reclamations: {
            creeLe: Date;
            id: number;
            statut: string;
            type: string;
        }[];
        photos: {
            creeLe: Date;
            id: number;
            creePar: {
                nom: string;
                matricule: string;
                prenoms: string;
            };
            type: string;
            legende: string;
        }[];
        evenements: ({
            agence: {
                nom: string;
            };
            utilisateur: {
                nom: string;
                matricule: string;
                prenoms: string;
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
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        statut: string;
        modifieLe: Date;
        libelle: string;
        observations: string | null;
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
    }>;
    parCode(u: UtilisateurConnecte, code: string): Promise<{
        id: number;
        code: string;
    }>;
    changerStatut(u: UtilisateurConnecte, id: number, dto: ChangerStatutDto): Promise<{
        vetement: {
            circuit: string;
            jeton: string;
            etapes: string[];
            etapeSuivante: string;
            statutAvantBlocage: string;
            modifiable: boolean;
            typeVetement: {
                nom: string;
            };
            prestation: {
                nom: string;
            };
            commande: {
                agence: {
                    id: number;
                    nom: string;
                };
                client: {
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
                observations: string;
            };
            reclamations: {
                creeLe: Date;
                id: number;
                statut: string;
                type: string;
            }[];
            photos: {
                creeLe: Date;
                id: number;
                creePar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
                type: string;
                legende: string;
            }[];
            evenements: ({
                agence: {
                    nom: string;
                };
                utilisateur: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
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
            pressingId: number;
            creeLe: Date;
            id: number;
            code: string;
            statut: string;
            modifieLe: Date;
            libelle: string;
            observations: string | null;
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
        };
        statutCommande: string;
    }>;
    enregistrerScan(u: UtilisateurConnecte, id: number): Promise<{
        enregistre: boolean;
    }>;
    modifier(u: UtilisateurConnecte, id: number, dto: ModifierVetementDto): Promise<{
        circuit: string;
        jeton: string;
        etapes: string[];
        etapeSuivante: string;
        statutAvantBlocage: string;
        modifiable: boolean;
        typeVetement: {
            nom: string;
        };
        prestation: {
            nom: string;
        };
        commande: {
            agence: {
                id: number;
                nom: string;
            };
            client: {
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
            observations: string;
        };
        reclamations: {
            creeLe: Date;
            id: number;
            statut: string;
            type: string;
        }[];
        photos: {
            creeLe: Date;
            id: number;
            creePar: {
                nom: string;
                matricule: string;
                prenoms: string;
            };
            type: string;
            legende: string;
        }[];
        evenements: ({
            agence: {
                nom: string;
            };
            utilisateur: {
                nom: string;
                matricule: string;
                prenoms: string;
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
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        statut: string;
        modifieLe: Date;
        libelle: string;
        observations: string | null;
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
    }>;
}
export declare class VetementsController {
    private service;
    constructor(service: VetementsService);
    atelier(filtres: FiltresAtelierDto, u: UtilisateurConnecte): Promise<{
        colonnes: {
            statut: "RECEIVED" | "SORTING" | "QUEUED" | "CLEANING" | "DRYING" | "IRONING" | "QUALITY_CHECK" | "PACKAGING" | "READY" | "ON_HOLD";
            total: number;
            vetements: {
                etapeSuivante: string;
                statutAvantBlocage: string;
                prestation: {
                    nom: string;
                };
                commande: {
                    agence: {
                        nom: string;
                    };
                    id: number;
                    numero: string;
                    retraitPrevuLe: Date;
                    priorite: string;
                };
                id: number;
                code: string;
                statut: string;
                libelle: string;
                couleur: string;
                statutDepuis: Date;
                motifBlocage: string;
                emplacement: string;
            }[];
        }[];
    }>;
    parCode(code: string, u: UtilisateurConnecte): Promise<{
        id: number;
        code: string;
    }>;
    fiche(id: number, u: UtilisateurConnecte): Promise<{
        circuit: string;
        jeton: string;
        etapes: string[];
        etapeSuivante: string;
        statutAvantBlocage: string;
        modifiable: boolean;
        typeVetement: {
            nom: string;
        };
        prestation: {
            nom: string;
        };
        commande: {
            agence: {
                id: number;
                nom: string;
            };
            client: {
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
            observations: string;
        };
        reclamations: {
            creeLe: Date;
            id: number;
            statut: string;
            type: string;
        }[];
        photos: {
            creeLe: Date;
            id: number;
            creePar: {
                nom: string;
                matricule: string;
                prenoms: string;
            };
            type: string;
            legende: string;
        }[];
        evenements: ({
            agence: {
                nom: string;
            };
            utilisateur: {
                nom: string;
                matricule: string;
                prenoms: string;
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
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        statut: string;
        modifieLe: Date;
        libelle: string;
        observations: string | null;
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
    }>;
    changerStatut(id: number, dto: ChangerStatutDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        vetement: {
            circuit: string;
            jeton: string;
            etapes: string[];
            etapeSuivante: string;
            statutAvantBlocage: string;
            modifiable: boolean;
            typeVetement: {
                nom: string;
            };
            prestation: {
                nom: string;
            };
            commande: {
                agence: {
                    id: number;
                    nom: string;
                };
                client: {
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
                observations: string;
            };
            reclamations: {
                creeLe: Date;
                id: number;
                statut: string;
                type: string;
            }[];
            photos: {
                creeLe: Date;
                id: number;
                creePar: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
                };
                type: string;
                legende: string;
            }[];
            evenements: ({
                agence: {
                    nom: string;
                };
                utilisateur: {
                    nom: string;
                    matricule: string;
                    prenoms: string;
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
            pressingId: number;
            creeLe: Date;
            id: number;
            code: string;
            statut: string;
            modifieLe: Date;
            libelle: string;
            observations: string | null;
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
        };
        statutCommande: string;
    }>>;
    scan(id: number, u: UtilisateurConnecte): Promise<{
        enregistre: boolean;
    }>;
    modifier(id: number, dto: ModifierVetementDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        circuit: string;
        jeton: string;
        etapes: string[];
        etapeSuivante: string;
        statutAvantBlocage: string;
        modifiable: boolean;
        typeVetement: {
            nom: string;
        };
        prestation: {
            nom: string;
        };
        commande: {
            agence: {
                id: number;
                nom: string;
            };
            client: {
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
            observations: string;
        };
        reclamations: {
            creeLe: Date;
            id: number;
            statut: string;
            type: string;
        }[];
        photos: {
            creeLe: Date;
            id: number;
            creePar: {
                nom: string;
                matricule: string;
                prenoms: string;
            };
            type: string;
            legende: string;
        }[];
        evenements: ({
            agence: {
                nom: string;
            };
            utilisateur: {
                nom: string;
                matricule: string;
                prenoms: string;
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
        pressingId: number;
        creeLe: Date;
        id: number;
        code: string;
        statut: string;
        modifieLe: Date;
        libelle: string;
        observations: string | null;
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
    }>>;
}
export declare class VetementsModule {
}
