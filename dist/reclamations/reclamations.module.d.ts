import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
import { AjouterPhotoDto, FichierRecu, PhotosService } from '../photos/photos.module';
export declare class RechercheReclamationsDto {
    statut?: string;
    type?: string;
    agenceId?: number;
    commandeId?: number;
    clientId?: number;
    du?: string;
    au?: string;
    recherche?: string;
    page?: number;
}
export declare class CreerReclamationDto {
    commandeId: number;
    vetementId?: number;
    type: string;
    description: string;
    responsableId?: number;
}
export declare class SuiviReclamationDto {
    statut?: string;
    commentaire?: string;
    decision?: string;
    responsableId?: number;
}
export declare class ReclamationsService {
    private prisma;
    private audit;
    private photos;
    constructor(prisma: PrismaService, audit: AuditService, photos: PhotosService);
    lister(u: UtilisateurConnecte, f: RechercheReclamationsDto): Promise<{
        elements: {
            agence: {
                id: number;
                nom: string;
            };
            commande: {
                client: {
                    id: number;
                    nomComplet: string;
                };
                id: number;
                numero: string;
            };
            vetement: {
                id: number;
                code: string;
                libelle: string;
            };
            creeLe: Date;
            id: number;
            statut: string;
            _count: {
                photos: number;
            };
            description: string;
            type: string;
            clotureeLe: Date;
            responsable: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        }[];
        total: number;
        page: number;
        taille: number;
        parStatut: {
            [k: string]: number;
        };
    }>;
    responsables(u: UtilisateurConnecte): Promise<{
        id: number;
        nom: string;
        matricule: string;
        prenoms: string;
    }[]>;
    private charger;
    fiche(u: UtilisateurConnecte, id: number): Promise<{
        transitions: string[];
        agence: {
            id: number;
            nom: string;
        };
        commande: {
            client: {
                id: number;
                telephone: string;
                nomComplet: string;
            };
            id: number;
            statut: string;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            remiseLe: Date;
            vetements: {
                id: number;
                code: string;
                statut: string;
                libelle: string;
            }[];
        };
        vetement: {
            id: number;
            code: string;
            statut: string;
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
            libelle: string;
            observations: string;
            couleur: string;
            marque: string;
            defauts: string;
        };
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
        creePar: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        responsable: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        suivis: ({
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        } & {
            pressingId: number;
            utilisateurId: number;
            creeLe: Date;
            id: number;
            ancienStatut: string | null;
            nouveauStatut: string | null;
            commentaire: string | null;
            reclamationId: number;
        })[];
        pressingId: number;
        creeLe: Date;
        id: number;
        statut: string;
        description: string;
        agenceId: number | null;
        creeParId: number;
        commandeId: number;
        type: string;
        vetementId: number | null;
        decision: string | null;
        responsableId: number | null;
        clotureeLe: Date | null;
    }>;
    creer(u: UtilisateurConnecte, dto: CreerReclamationDto): Promise<{
        transitions: string[];
        agence: {
            id: number;
            nom: string;
        };
        commande: {
            client: {
                id: number;
                telephone: string;
                nomComplet: string;
            };
            id: number;
            statut: string;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            remiseLe: Date;
            vetements: {
                id: number;
                code: string;
                statut: string;
                libelle: string;
            }[];
        };
        vetement: {
            id: number;
            code: string;
            statut: string;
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
            libelle: string;
            observations: string;
            couleur: string;
            marque: string;
            defauts: string;
        };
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
        creePar: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        responsable: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        suivis: ({
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        } & {
            pressingId: number;
            utilisateurId: number;
            creeLe: Date;
            id: number;
            ancienStatut: string | null;
            nouveauStatut: string | null;
            commentaire: string | null;
            reclamationId: number;
        })[];
        pressingId: number;
        creeLe: Date;
        id: number;
        statut: string;
        description: string;
        agenceId: number | null;
        creeParId: number;
        commandeId: number;
        type: string;
        vetementId: number | null;
        decision: string | null;
        responsableId: number | null;
        clotureeLe: Date | null;
    }>;
    private refuserSiActive;
    private verifierResponsable;
    suivre(u: UtilisateurConnecte, id: number, dto: SuiviReclamationDto): Promise<{
        transitions: string[];
        agence: {
            id: number;
            nom: string;
        };
        commande: {
            client: {
                id: number;
                telephone: string;
                nomComplet: string;
            };
            id: number;
            statut: string;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            remiseLe: Date;
            vetements: {
                id: number;
                code: string;
                statut: string;
                libelle: string;
            }[];
        };
        vetement: {
            id: number;
            code: string;
            statut: string;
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
            libelle: string;
            observations: string;
            couleur: string;
            marque: string;
            defauts: string;
        };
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
        creePar: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        responsable: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        suivis: ({
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        } & {
            pressingId: number;
            utilisateurId: number;
            creeLe: Date;
            id: number;
            ancienStatut: string | null;
            nouveauStatut: string | null;
            commentaire: string | null;
            reclamationId: number;
        })[];
        pressingId: number;
        creeLe: Date;
        id: number;
        statut: string;
        description: string;
        agenceId: number | null;
        creeParId: number;
        commandeId: number;
        type: string;
        vetementId: number | null;
        decision: string | null;
        responsableId: number | null;
        clotureeLe: Date | null;
    }>;
    private nomUtilisateur;
    ajouterPhoto(u: UtilisateurConnecte, id: number, fichier: FichierRecu | undefined, dto: AjouterPhotoDto): Promise<{
        creeLe: Date;
        id: number;
        creePar: {
            nom: string;
            matricule: string;
            prenoms: string;
        };
        type: string;
        legende: string;
    }>;
}
export declare class ReclamationsController {
    private service;
    constructor(service: ReclamationsService);
    lister(f: RechercheReclamationsDto, u: UtilisateurConnecte): Promise<{
        elements: {
            agence: {
                id: number;
                nom: string;
            };
            commande: {
                client: {
                    id: number;
                    nomComplet: string;
                };
                id: number;
                numero: string;
            };
            vetement: {
                id: number;
                code: string;
                libelle: string;
            };
            creeLe: Date;
            id: number;
            statut: string;
            _count: {
                photos: number;
            };
            description: string;
            type: string;
            clotureeLe: Date;
            responsable: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        }[];
        total: number;
        page: number;
        taille: number;
        parStatut: {
            [k: string]: number;
        };
    }>;
    responsables(u: UtilisateurConnecte): Promise<{
        id: number;
        nom: string;
        matricule: string;
        prenoms: string;
    }[]>;
    fiche(id: number, u: UtilisateurConnecte): Promise<{
        transitions: string[];
        agence: {
            id: number;
            nom: string;
        };
        commande: {
            client: {
                id: number;
                telephone: string;
                nomComplet: string;
            };
            id: number;
            statut: string;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            remiseLe: Date;
            vetements: {
                id: number;
                code: string;
                statut: string;
                libelle: string;
            }[];
        };
        vetement: {
            id: number;
            code: string;
            statut: string;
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
            libelle: string;
            observations: string;
            couleur: string;
            marque: string;
            defauts: string;
        };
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
        creePar: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        responsable: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        suivis: ({
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        } & {
            pressingId: number;
            utilisateurId: number;
            creeLe: Date;
            id: number;
            ancienStatut: string | null;
            nouveauStatut: string | null;
            commentaire: string | null;
            reclamationId: number;
        })[];
        pressingId: number;
        creeLe: Date;
        id: number;
        statut: string;
        description: string;
        agenceId: number | null;
        creeParId: number;
        commandeId: number;
        type: string;
        vetementId: number | null;
        decision: string | null;
        responsableId: number | null;
        clotureeLe: Date | null;
    }>;
    creer(dto: CreerReclamationDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        transitions: string[];
        agence: {
            id: number;
            nom: string;
        };
        commande: {
            client: {
                id: number;
                telephone: string;
                nomComplet: string;
            };
            id: number;
            statut: string;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            remiseLe: Date;
            vetements: {
                id: number;
                code: string;
                statut: string;
                libelle: string;
            }[];
        };
        vetement: {
            id: number;
            code: string;
            statut: string;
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
            libelle: string;
            observations: string;
            couleur: string;
            marque: string;
            defauts: string;
        };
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
        creePar: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        responsable: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        suivis: ({
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        } & {
            pressingId: number;
            utilisateurId: number;
            creeLe: Date;
            id: number;
            ancienStatut: string | null;
            nouveauStatut: string | null;
            commentaire: string | null;
            reclamationId: number;
        })[];
        pressingId: number;
        creeLe: Date;
        id: number;
        statut: string;
        description: string;
        agenceId: number | null;
        creeParId: number;
        commandeId: number;
        type: string;
        vetementId: number | null;
        decision: string | null;
        responsableId: number | null;
        clotureeLe: Date | null;
    }>>;
    suivre(id: number, dto: SuiviReclamationDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        transitions: string[];
        agence: {
            id: number;
            nom: string;
        };
        commande: {
            client: {
                id: number;
                telephone: string;
                nomComplet: string;
            };
            id: number;
            statut: string;
            numero: string;
            deposeLe: Date;
            retraitPrevuLe: Date;
            montantTotal: Prisma.Decimal;
            montantPaye: Prisma.Decimal;
            solde: Prisma.Decimal;
            remiseLe: Date;
            vetements: {
                id: number;
                code: string;
                statut: string;
                libelle: string;
            }[];
        };
        vetement: {
            id: number;
            code: string;
            statut: string;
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
            libelle: string;
            observations: string;
            couleur: string;
            marque: string;
            defauts: string;
        };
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
        creePar: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        responsable: {
            id: number;
            nom: string;
            matricule: string;
            prenoms: string;
        };
        suivis: ({
            utilisateur: {
                id: number;
                nom: string;
                matricule: string;
                prenoms: string;
            };
        } & {
            pressingId: number;
            utilisateurId: number;
            creeLe: Date;
            id: number;
            ancienStatut: string | null;
            nouveauStatut: string | null;
            commentaire: string | null;
            reclamationId: number;
        })[];
        pressingId: number;
        creeLe: Date;
        id: number;
        statut: string;
        description: string;
        agenceId: number | null;
        creeParId: number;
        commandeId: number;
        type: string;
        vetementId: number | null;
        decision: string | null;
        responsableId: number | null;
        clotureeLe: Date | null;
    }>>;
    ajouterPhoto(id: number, fichier: FichierRecu | undefined, dto: AjouterPhotoDto, u: UtilisateurConnecte): Promise<import("../common/reponse").ReponseAvecMessage<{
        creeLe: Date;
        id: number;
        creePar: {
            nom: string;
            matricule: string;
            prenoms: string;
        };
        type: string;
        legende: string;
    }>>;
}
export declare class ReclamationsModule {
}
