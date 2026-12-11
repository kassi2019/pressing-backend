import { PrismaService } from '../prisma/prisma.service';
import { UtilisateurConnecte } from '../auth/utilisateur-connecte';
export declare class FiltresRapportDto {
    du: string;
    au: string;
    agenceId?: number;
    utilisateurId?: number;
}
export declare class RapportsService {
    private prisma;
    constructor(prisma: PrismaService);
    rapport(u: UtilisateurConnecte, f: FiltresRapportDto): Promise<{
        perimetre: string;
        periode: {
            du: string;
            au: string;
            jours: number;
        };
        filtres: {
            agenceId: number;
            utilisateurId: number;
            utilisateurImpose: boolean;
        };
        utilisateurs: any[];
        encaissements: {
            nombre: number;
            encaisse: number;
            rembourse: number;
            net: number;
            avances: number;
            reglesAuRetrait: number;
            parMoyen: ({
                moyen: string;
                nombre: number;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            parJour: ({
                date: string;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            parUtilisateur: ({
                utilisateur: string;
                matricule: string;
                nombre: number;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            remboursements: {
                id: number;
                payeLe: Date;
                montant: number;
                moyen: string;
                motif: string;
                commande: {
                    id: number;
                    numero: string;
                    client: string;
                };
                par: string;
            }[];
        };
        caisse: {
            clotures: number;
            avecEcart: number;
            manquants: number;
            excedents: number;
            caissesOuvertes: number;
            sessions: {
                id: number;
                ouverteLe: Date;
                clotureeLe: Date;
                caissier: string;
                matricule: string;
                agence: string;
                attendu: number;
                compte: number;
                ecart: number;
                observations: string;
            }[];
        };
        genereLe: Date;
    } | {
        soldes: {
            totalDu: number;
            nbCommandes: number;
            plusGros: {
                solde: number;
                client: {
                    id: number;
                    telephone: string;
                    nomComplet: string;
                };
                id: number;
                statut: string;
                numero: string;
                deposeLe: Date;
            }[];
            credits: {
                nombre: number;
                montant: number;
                liste: {
                    id: number;
                    remisLe: Date;
                    montant: number;
                    motif: string;
                    par: string;
                    commande: {
                        id: number;
                        numero: string;
                        client: string;
                        soldeActuel: number;
                    };
                }[];
            };
        };
        reclamations: {
            total: number;
            parType: {
                [k: string]: number;
            };
            parStatut: {
                [k: string]: number;
            };
            activesAujourdhui: number;
        };
        commandes: {
            recues: number;
            annulees: number;
            express: number;
            parStatut: Record<string, number>;
            enRetardActuellement: number;
            terminees: number;
            tempsMoyenHeures: number;
            echeances: number;
            retards: number;
            tauxRetard: number;
        };
        ventes: {
            chiffreAffaires: number;
            nbCommandes: number;
            nbVetements: number;
            panierMoyen: number;
            remises: number;
            supplements: number;
            resteADu: number;
            parJour: {
                montant: number;
                date: string;
                nombre: number;
            }[];
            parAgence: ({
                agence: string;
                nombre: number;
                montant: number;
            } & {
                montant: number;
            })[];
            parPrestation: ({
                prestation: string;
                vetements: number;
                montant: number;
            } & {
                montant: number;
            })[];
            parUtilisateur: ({
                utilisateur: string;
                matricule: string;
                nombre: number;
                montant: number;
            } & {
                montant: number;
            })[];
        };
        perimetre: string;
        periode: {
            du: string;
            au: string;
            jours: number;
        };
        filtres: {
            agenceId: number;
            utilisateurId: number;
            utilisateurImpose: boolean;
        };
        utilisateurs: any[];
        encaissements: {
            nombre: number;
            encaisse: number;
            rembourse: number;
            net: number;
            avances: number;
            reglesAuRetrait: number;
            parMoyen: ({
                moyen: string;
                nombre: number;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            parJour: ({
                date: string;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            parUtilisateur: ({
                utilisateur: string;
                matricule: string;
                nombre: number;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            remboursements: {
                id: number;
                payeLe: Date;
                montant: number;
                moyen: string;
                motif: string;
                commande: {
                    id: number;
                    numero: string;
                    client: string;
                };
                par: string;
            }[];
        };
        caisse: {
            clotures: number;
            avecEcart: number;
            manquants: number;
            excedents: number;
            caissesOuvertes: number;
            sessions: {
                id: number;
                ouverteLe: Date;
                clotureeLe: Date;
                caissier: string;
                matricule: string;
                agence: string;
                attendu: number;
                compte: number;
                ecart: number;
                observations: string;
            }[];
        };
        genereLe: Date;
    }>;
    private activite;
    private encaissements;
    private caisse;
    private soldes;
    private reclamations;
}
export declare class RapportsController {
    private service;
    constructor(service: RapportsService);
    rapport(f: FiltresRapportDto, u: UtilisateurConnecte): Promise<{
        perimetre: string;
        periode: {
            du: string;
            au: string;
            jours: number;
        };
        filtres: {
            agenceId: number;
            utilisateurId: number;
            utilisateurImpose: boolean;
        };
        utilisateurs: any[];
        encaissements: {
            nombre: number;
            encaisse: number;
            rembourse: number;
            net: number;
            avances: number;
            reglesAuRetrait: number;
            parMoyen: ({
                moyen: string;
                nombre: number;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            parJour: ({
                date: string;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            parUtilisateur: ({
                utilisateur: string;
                matricule: string;
                nombre: number;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            remboursements: {
                id: number;
                payeLe: Date;
                montant: number;
                moyen: string;
                motif: string;
                commande: {
                    id: number;
                    numero: string;
                    client: string;
                };
                par: string;
            }[];
        };
        caisse: {
            clotures: number;
            avecEcart: number;
            manquants: number;
            excedents: number;
            caissesOuvertes: number;
            sessions: {
                id: number;
                ouverteLe: Date;
                clotureeLe: Date;
                caissier: string;
                matricule: string;
                agence: string;
                attendu: number;
                compte: number;
                ecart: number;
                observations: string;
            }[];
        };
        genereLe: Date;
    } | {
        soldes: {
            totalDu: number;
            nbCommandes: number;
            plusGros: {
                solde: number;
                client: {
                    id: number;
                    telephone: string;
                    nomComplet: string;
                };
                id: number;
                statut: string;
                numero: string;
                deposeLe: Date;
            }[];
            credits: {
                nombre: number;
                montant: number;
                liste: {
                    id: number;
                    remisLe: Date;
                    montant: number;
                    motif: string;
                    par: string;
                    commande: {
                        id: number;
                        numero: string;
                        client: string;
                        soldeActuel: number;
                    };
                }[];
            };
        };
        reclamations: {
            total: number;
            parType: {
                [k: string]: number;
            };
            parStatut: {
                [k: string]: number;
            };
            activesAujourdhui: number;
        };
        commandes: {
            recues: number;
            annulees: number;
            express: number;
            parStatut: Record<string, number>;
            enRetardActuellement: number;
            terminees: number;
            tempsMoyenHeures: number;
            echeances: number;
            retards: number;
            tauxRetard: number;
        };
        ventes: {
            chiffreAffaires: number;
            nbCommandes: number;
            nbVetements: number;
            panierMoyen: number;
            remises: number;
            supplements: number;
            resteADu: number;
            parJour: {
                montant: number;
                date: string;
                nombre: number;
            }[];
            parAgence: ({
                agence: string;
                nombre: number;
                montant: number;
            } & {
                montant: number;
            })[];
            parPrestation: ({
                prestation: string;
                vetements: number;
                montant: number;
            } & {
                montant: number;
            })[];
            parUtilisateur: ({
                utilisateur: string;
                matricule: string;
                nombre: number;
                montant: number;
            } & {
                montant: number;
            })[];
        };
        perimetre: string;
        periode: {
            du: string;
            au: string;
            jours: number;
        };
        filtres: {
            agenceId: number;
            utilisateurId: number;
            utilisateurImpose: boolean;
        };
        utilisateurs: any[];
        encaissements: {
            nombre: number;
            encaisse: number;
            rembourse: number;
            net: number;
            avances: number;
            reglesAuRetrait: number;
            parMoyen: ({
                moyen: string;
                nombre: number;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            parJour: ({
                date: string;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            parUtilisateur: ({
                utilisateur: string;
                matricule: string;
                nombre: number;
                encaisse: number;
                rembourse: number;
            } & {
                encaisse: number;
                rembourse: number;
                net: number;
            })[];
            remboursements: {
                id: number;
                payeLe: Date;
                montant: number;
                moyen: string;
                motif: string;
                commande: {
                    id: number;
                    numero: string;
                    client: string;
                };
                par: string;
            }[];
        };
        caisse: {
            clotures: number;
            avecEcart: number;
            manquants: number;
            excedents: number;
            caissesOuvertes: number;
            sessions: {
                id: number;
                ouverteLe: Date;
                clotureeLe: Date;
                caissier: string;
                matricule: string;
                agence: string;
                attendu: number;
                compte: number;
                ecart: number;
                observations: string;
            }[];
        };
        genereLe: Date;
    }>;
}
export declare class RapportsModule {
}
