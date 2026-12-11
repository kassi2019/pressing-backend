BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[pressings] (
    [pressing_id] INT NOT NULL IDENTITY(1,1),
    [code] VARCHAR(10) NOT NULL,
    [nom] NVARCHAR(160) NOT NULL,
    [raison_sociale] NVARCHAR(200),
    [telephone] NVARCHAR(30),
    [email] NVARCHAR(180),
    [adresse] NVARCHAR(300),
    [logo_url] NVARCHAR(500),
    [statut] VARCHAR(20) NOT NULL CONSTRAINT [pressings_statut_df] DEFAULT 'ACTIF',
    [devise] VARCHAR(3) NOT NULL CONSTRAINT [pressings_devise_df] DEFAULT 'XOF',
    [fuseau_horaire] VARCHAR(60) NOT NULL CONSTRAINT [pressings_fuseau_horaire_df] DEFAULT 'Africa/Abidjan',
    [delai_normal_heures] INT NOT NULL CONSTRAINT [pressings_delai_normal_heures_df] DEFAULT 48,
    [delai_express_heures] INT NOT NULL CONSTRAINT [pressings_delai_express_heures_df] DEFAULT 24,
    [retrait_partiel_autorise] BIT NOT NULL CONSTRAINT [pressings_retrait_partiel_autorise_df] DEFAULT 1,
    [entete_ticket] NVARCHAR(500),
    [pied_ticket] NVARCHAR(500),
    [dernier_matricule] INT NOT NULL CONSTRAINT [pressings_dernier_matricule_df] DEFAULT 0,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [pressings_cree_le_df] DEFAULT sysutcdatetime(),
    [modifie_le] DATETIME2 NOT NULL,
    CONSTRAINT [pressings_pkey] PRIMARY KEY CLUSTERED ([pressing_id]),
    CONSTRAINT [pressings_code_key] UNIQUE NONCLUSTERED ([code])
);

-- CreateTable
CREATE TABLE [dbo].[formules_abonnement] (
    [formule_id] INT NOT NULL IDENTITY(1,1),
    [code] VARCHAR(30) NOT NULL,
    [libelle] NVARCHAR(120) NOT NULL,
    [prix_mensuel] DECIMAL(18,2) NOT NULL CONSTRAINT [formules_abonnement_prix_mensuel_df] DEFAULT 0,
    [max_agences] INT,
    [max_utilisateurs] INT,
    [max_commandes_par_mois] INT,
    [actif] BIT NOT NULL CONSTRAINT [formules_abonnement_actif_df] DEFAULT 1,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [formules_abonnement_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [formules_abonnement_pkey] PRIMARY KEY CLUSTERED ([formule_id]),
    CONSTRAINT [formules_abonnement_code_key] UNIQUE NONCLUSTERED ([code])
);

-- CreateTable
CREATE TABLE [dbo].[abonnements] (
    [abonnement_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [formule_id] INT NOT NULL,
    [debut_le] DATETIME2 NOT NULL,
    [fin_le] DATETIME2,
    [statut] VARCHAR(20) NOT NULL CONSTRAINT [abonnements_statut_df] DEFAULT 'ACTIF',
    [notes] NVARCHAR(500),
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [abonnements_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [abonnements_pkey] PRIMARY KEY CLUSTERED ([abonnement_id])
);

-- CreateTable
CREATE TABLE [dbo].[agences] (
    [agence_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [code] VARCHAR(10) NOT NULL,
    [nom] NVARCHAR(120) NOT NULL,
    [adresse] NVARCHAR(300),
    [telephone] NVARCHAR(30),
    [horaires] NVARCHAR(1000),
    [actif] BIT NOT NULL CONSTRAINT [agences_actif_df] DEFAULT 1,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [agences_cree_le_df] DEFAULT sysutcdatetime(),
    [modifie_le] DATETIME2 NOT NULL,
    CONSTRAINT [agences_pkey] PRIMARY KEY CLUSTERED ([agence_id]),
    CONSTRAINT [agences_pressing_id_code_key] UNIQUE NONCLUSTERED ([pressing_id],[code])
);

-- CreateTable
CREATE TABLE [dbo].[utilisateurs] (
    [utilisateur_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT,
    [matricule] VARCHAR(30) NOT NULL,
    [nom] NVARCHAR(80) NOT NULL,
    [prenoms] NVARCHAR(120),
    [telephone] NVARCHAR(30),
    [email] NVARCHAR(180),
    [mot_de_passe_hash] NVARCHAR(200) NOT NULL,
    [doit_changer_mdp] BIT NOT NULL CONSTRAINT [utilisateurs_doit_changer_mdp_df] DEFAULT 1,
    [est_admin_plateforme] BIT NOT NULL CONSTRAINT [utilisateurs_est_admin_plateforme_df] DEFAULT 0,
    [actif] BIT NOT NULL CONSTRAINT [utilisateurs_actif_df] DEFAULT 1,
    [remise_max_pct] DECIMAL(5,2) NOT NULL CONSTRAINT [utilisateurs_remise_max_pct_df] DEFAULT 0,
    [echecs_connexion] INT NOT NULL CONSTRAINT [utilisateurs_echecs_connexion_df] DEFAULT 0,
    [bloque_jusqu_a] DATETIME2,
    [derniere_connexion] DATETIME2,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [utilisateurs_cree_le_df] DEFAULT sysutcdatetime(),
    [modifie_le] DATETIME2 NOT NULL,
    CONSTRAINT [utilisateurs_pkey] PRIMARY KEY CLUSTERED ([utilisateur_id]),
    CONSTRAINT [utilisateurs_matricule_key] UNIQUE NONCLUSTERED ([matricule])
);

-- CreateTable
CREATE TABLE [dbo].[utilisateurs_agences] (
    [utilisateur_id] INT NOT NULL,
    [agence_id] INT NOT NULL,
    [pressing_id] INT NOT NULL,
    CONSTRAINT [utilisateurs_agences_pkey] PRIMARY KEY CLUSTERED ([utilisateur_id],[agence_id])
);

-- CreateTable
CREATE TABLE [dbo].[roles] (
    [role_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT,
    [code] VARCHAR(40) NOT NULL,
    [libelle] NVARCHAR(120) NOT NULL,
    [description] NVARCHAR(300),
    [est_systeme] BIT NOT NULL CONSTRAINT [roles_est_systeme_df] DEFAULT 0,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [roles_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [roles_pkey] PRIMARY KEY CLUSTERED ([role_id]),
    CONSTRAINT [roles_pressing_id_code_key] UNIQUE NONCLUSTERED ([pressing_id],[code])
);

-- CreateTable
CREATE TABLE [dbo].[utilisateurs_roles] (
    [utilisateur_id] INT NOT NULL,
    [role_id] INT NOT NULL,
    [pressing_id] INT,
    CONSTRAINT [utilisateurs_roles_pkey] PRIMARY KEY CLUSTERED ([utilisateur_id],[role_id])
);

-- CreateTable
CREATE TABLE [dbo].[permissions] (
    [permission_id] INT NOT NULL IDENTITY(1,1),
    [code] VARCHAR(60) NOT NULL,
    [libelle] NVARCHAR(160) NOT NULL,
    [module] VARCHAR(40) NOT NULL,
    CONSTRAINT [permissions_pkey] PRIMARY KEY CLUSTERED ([permission_id]),
    CONSTRAINT [permissions_code_key] UNIQUE NONCLUSTERED ([code])
);

-- CreateTable
CREATE TABLE [dbo].[roles_permissions] (
    [role_id] INT NOT NULL,
    [permission_id] INT NOT NULL,
    CONSTRAINT [roles_permissions_pkey] PRIMARY KEY CLUSTERED ([role_id],[permission_id])
);

-- CreateTable
CREATE TABLE [dbo].[jetons_renouvellement] (
    [jeton_id] INT NOT NULL IDENTITY(1,1),
    [utilisateur_id] INT NOT NULL,
    [empreinte] CHAR(64) NOT NULL,
    [expire_le] DATETIME2 NOT NULL,
    [revoque_le] DATETIME2,
    [remplace_par] INT,
    [adresse_ip] VARCHAR(64),
    [navigateur] NVARCHAR(300),
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [jetons_renouvellement_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [jetons_renouvellement_pkey] PRIMARY KEY CLUSTERED ([jeton_id]),
    CONSTRAINT [jetons_renouvellement_empreinte_key] UNIQUE NONCLUSTERED ([empreinte])
);

-- CreateTable
CREATE TABLE [dbo].[clients] (
    [client_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [nom_complet] NVARCHAR(160) NOT NULL,
    [telephone] NVARCHAR(30) NOT NULL,
    [email] NVARCHAR(180),
    [adresse] NVARCHAR(300),
    [notes] NVARCHAR(500),
    [archive] BIT NOT NULL CONSTRAINT [clients_archive_df] DEFAULT 0,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [clients_cree_le_df] DEFAULT sysutcdatetime(),
    [modifie_le] DATETIME2 NOT NULL,
    CONSTRAINT [clients_pkey] PRIMARY KEY CLUSTERED ([client_id])
);

-- CreateTable
CREATE TABLE [dbo].[types_vetements] (
    [type_vetement_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [nom] NVARCHAR(120) NOT NULL,
    [categorie] NVARCHAR(60),
    [ordre] INT NOT NULL CONSTRAINT [types_vetements_ordre_df] DEFAULT 0,
    [actif] BIT NOT NULL CONSTRAINT [types_vetements_actif_df] DEFAULT 1,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [types_vetements_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [types_vetements_pkey] PRIMARY KEY CLUSTERED ([type_vetement_id]),
    CONSTRAINT [types_vetements_pressing_id_nom_key] UNIQUE NONCLUSTERED ([pressing_id],[nom])
);

-- CreateTable
CREATE TABLE [dbo].[prestations] (
    [prestation_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [nom] NVARCHAR(120) NOT NULL,
    [description] NVARCHAR(300),
    [duree_defaut_heures] INT NOT NULL CONSTRAINT [prestations_duree_defaut_heures_df] DEFAULT 48,
    [circuit] VARCHAR(400),
    [actif] BIT NOT NULL CONSTRAINT [prestations_actif_df] DEFAULT 1,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [prestations_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [prestations_pkey] PRIMARY KEY CLUSTERED ([prestation_id]),
    CONSTRAINT [prestations_pressing_id_nom_key] UNIQUE NONCLUSTERED ([pressing_id],[nom])
);

-- CreateTable
CREATE TABLE [dbo].[tarifs] (
    [tarif_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [type_vetement_id] INT NOT NULL,
    [prestation_id] INT NOT NULL,
    [variante] NVARCHAR(60),
    [prix] DECIMAL(18,2) NOT NULL,
    [valide_du] DATETIME2 NOT NULL CONSTRAINT [tarifs_valide_du_df] DEFAULT sysutcdatetime(),
    [valide_jusqu_au] DATETIME2,
    CONSTRAINT [tarifs_pkey] PRIMARY KEY CLUSTERED ([tarif_id])
);

-- CreateTable
CREATE TABLE [dbo].[supplements] (
    [supplement_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [nom] NVARCHAR(120) NOT NULL,
    [type] VARCHAR(12) NOT NULL CONSTRAINT [supplements_type_df] DEFAULT 'MONTANT',
    [valeur] DECIMAL(18,2) NOT NULL,
    [actif] BIT NOT NULL CONSTRAINT [supplements_actif_df] DEFAULT 1,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [supplements_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [supplements_pkey] PRIMARY KEY CLUSTERED ([supplement_id])
);

-- CreateTable
CREATE TABLE [dbo].[compteurs_commandes] (
    [pressing_id] INT NOT NULL,
    [agence_id] INT NOT NULL,
    [annee] INT NOT NULL,
    [dernier_numero] INT NOT NULL CONSTRAINT [compteurs_commandes_dernier_numero_df] DEFAULT 0,
    CONSTRAINT [compteurs_commandes_pkey] PRIMARY KEY CLUSTERED ([pressing_id],[agence_id],[annee])
);

-- CreateTable
CREATE TABLE [dbo].[commandes] (
    [commande_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [agence_id] INT NOT NULL,
    [client_id] INT NOT NULL,
    [numero] NVARCHAR(40) NOT NULL,
    [depose_le] DATETIME2 NOT NULL CONSTRAINT [commandes_depose_le_df] DEFAULT sysutcdatetime(),
    [retrait_prevu_le] DATETIME2,
    [priorite] VARCHAR(12) NOT NULL CONSTRAINT [commandes_priorite_df] DEFAULT 'NORMAL',
    [statut] VARCHAR(24) NOT NULL CONSTRAINT [commandes_statut_df] DEFAULT 'RECEIVED',
    [sous_total] DECIMAL(18,2) NOT NULL CONSTRAINT [commandes_sous_total_df] DEFAULT 0,
    [montant_supplements] DECIMAL(18,2) NOT NULL CONSTRAINT [commandes_montant_supplements_df] DEFAULT 0,
    [montant_remise] DECIMAL(18,2) NOT NULL CONSTRAINT [commandes_montant_remise_df] DEFAULT 0,
    [motif_remise] NVARCHAR(300),
    [montant_total] DECIMAL(18,2) NOT NULL CONSTRAINT [commandes_montant_total_df] DEFAULT 0,
    [montant_paye] DECIMAL(18,2) NOT NULL CONSTRAINT [commandes_montant_paye_df] DEFAULT 0,
    [solde] DECIMAL(18,2) NOT NULL CONSTRAINT [commandes_solde_df] DEFAULT 0,
    [observations] NVARCHAR(500),
    [retiree_par] NVARCHAR(160),
    [remise_le] DATETIME2,
    [annulee_le] DATETIME2,
    [motif_annulation] NVARCHAR(300),
    [cree_par] INT NOT NULL,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [commandes_cree_le_df] DEFAULT sysutcdatetime(),
    [modifie_le] DATETIME2 NOT NULL,
    CONSTRAINT [commandes_pkey] PRIMARY KEY CLUSTERED ([commande_id]),
    CONSTRAINT [commandes_pressing_id_numero_key] UNIQUE NONCLUSTERED ([pressing_id],[numero])
);

-- CreateTable
CREATE TABLE [dbo].[commandes_supplements] (
    [commande_supplement_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [commande_id] INT NOT NULL,
    [supplement_id] INT,
    [libelle] NVARCHAR(120) NOT NULL,
    [montant] DECIMAL(18,2) NOT NULL,
    CONSTRAINT [commandes_supplements_pkey] PRIMARY KEY CLUSTERED ([commande_supplement_id])
);

-- CreateTable
CREATE TABLE [dbo].[vetements] (
    [vetement_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [commande_id] INT NOT NULL,
    [code] VARCHAR(30) NOT NULL,
    [type_vetement_id] INT,
    [prestation_id] INT,
    [libelle] NVARCHAR(200) NOT NULL,
    [quantite] INT NOT NULL CONSTRAINT [vetements_quantite_df] DEFAULT 1,
    [prix_unitaire] DECIMAL(18,2) NOT NULL,
    [montant_ligne] DECIMAL(18,2) NOT NULL,
    [couleur] NVARCHAR(60),
    [marque] NVARCHAR(80),
    [taille] NVARCHAR(30),
    [observations] NVARCHAR(500),
    [defauts] NVARCHAR(500),
    [circuit] VARCHAR(400),
    [statut] VARCHAR(24) NOT NULL CONSTRAINT [vetements_statut_df] DEFAULT 'RECEIVED',
    [motif_blocage] NVARCHAR(300),
    [emplacement] NVARCHAR(60),
    [remis_le] DATETIME2,
    [remis_par] INT,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [vetements_cree_le_df] DEFAULT sysutcdatetime(),
    [modifie_le] DATETIME2 NOT NULL,
    CONSTRAINT [vetements_pkey] PRIMARY KEY CLUSTERED ([vetement_id]),
    CONSTRAINT [vetements_pressing_id_code_key] UNIQUE NONCLUSTERED ([pressing_id],[code])
);

-- CreateTable
CREATE TABLE [dbo].[qr_codes] (
    [qr_code_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [vetement_id] INT,
    [commande_id] INT,
    [jeton] CHAR(32) NOT NULL,
    [type] VARCHAR(12) NOT NULL,
    [actif] BIT NOT NULL CONSTRAINT [qr_codes_actif_df] DEFAULT 1,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [qr_codes_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [qr_codes_pkey] PRIMARY KEY CLUSTERED ([qr_code_id]),
    CONSTRAINT [qr_codes_jeton_key] UNIQUE NONCLUSTERED ([jeton])
);

-- CreateTable
CREATE TABLE [dbo].[evenements_production] (
    [evenement_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [vetement_id] INT NOT NULL,
    [utilisateur_id] INT NOT NULL,
    [agence_id] INT,
    [ancien_statut] VARCHAR(24),
    [nouveau_statut] VARCHAR(24) NOT NULL,
    [source] VARCHAR(10) NOT NULL CONSTRAINT [evenements_production_source_df] DEFAULT 'MANUEL',
    [commentaire] NVARCHAR(500),
    [survenu_le] DATETIME2 NOT NULL CONSTRAINT [evenements_production_survenu_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [evenements_production_pkey] PRIMARY KEY CLUSTERED ([evenement_id])
);

-- CreateTable
CREATE TABLE [dbo].[photos] (
    [photo_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [vetement_id] INT,
    [reclamation_id] INT,
    [cle_fichier] NVARCHAR(300) NOT NULL,
    [type_mime] VARCHAR(60),
    [type] VARCHAR(20) NOT NULL,
    [cree_par] INT NOT NULL,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [photos_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [photos_pkey] PRIMARY KEY CLUSTERED ([photo_id])
);

-- CreateTable
CREATE TABLE [dbo].[sessions_caisse] (
    [session_caisse_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [agence_id] INT NOT NULL,
    [utilisateur_id] INT NOT NULL,
    [ouverte_le] DATETIME2 NOT NULL CONSTRAINT [sessions_caisse_ouverte_le_df] DEFAULT sysutcdatetime(),
    [fond_de_caisse] DECIMAL(18,2) NOT NULL CONSTRAINT [sessions_caisse_fond_de_caisse_df] DEFAULT 0,
    [cloturee_le] DATETIME2,
    [montant_attendu] DECIMAL(18,2),
    [montant_compte] DECIMAL(18,2),
    [statut] VARCHAR(10) NOT NULL CONSTRAINT [sessions_caisse_statut_df] DEFAULT 'OUVERTE',
    [observations] NVARCHAR(500),
    CONSTRAINT [sessions_caisse_pkey] PRIMARY KEY CLUSTERED ([session_caisse_id])
);

-- CreateTable
CREATE TABLE [dbo].[paiements] (
    [paiement_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [commande_id] INT NOT NULL,
    [session_caisse_id] INT,
    [type] VARCHAR(14) NOT NULL CONSTRAINT [paiements_type_df] DEFAULT 'PAIEMENT',
    [montant] DECIMAL(18,2) NOT NULL,
    [moyen] VARCHAR(20) NOT NULL,
    [reference] NVARCHAR(100),
    [motif] NVARCHAR(300),
    [autorise_par] INT,
    [recu_par] INT NOT NULL,
    [paye_le] DATETIME2 NOT NULL CONSTRAINT [paiements_paye_le_df] DEFAULT sysutcdatetime(),
    [statut] VARCHAR(10) NOT NULL CONSTRAINT [paiements_statut_df] DEFAULT 'CONFIRME',
    [annule_le] DATETIME2,
    [motif_annulation] NVARCHAR(300),
    CONSTRAINT [paiements_pkey] PRIMARY KEY CLUSTERED ([paiement_id])
);

-- CreateTable
CREATE TABLE [dbo].[cles_idempotence] (
    [pressing_id] INT NOT NULL,
    [cle] VARCHAR(80) NOT NULL,
    [portee] VARCHAR(80) NOT NULL,
    [resultat_id] VARCHAR(80),
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [cles_idempotence_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [cles_idempotence_pkey] PRIMARY KEY CLUSTERED ([pressing_id],[cle])
);

-- CreateTable
CREATE TABLE [dbo].[reclamations] (
    [reclamation_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [agence_id] INT,
    [commande_id] INT NOT NULL,
    [vetement_id] INT,
    [type] VARCHAR(20) NOT NULL,
    [description] NVARCHAR(1000) NOT NULL,
    [statut] VARCHAR(16) NOT NULL CONSTRAINT [reclamations_statut_df] DEFAULT 'OUVERTE',
    [decision] NVARCHAR(1000),
    [responsable_id] INT,
    [cree_par] INT NOT NULL,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [reclamations_cree_le_df] DEFAULT sysutcdatetime(),
    [cloturee_le] DATETIME2,
    CONSTRAINT [reclamations_pkey] PRIMARY KEY CLUSTERED ([reclamation_id])
);

-- CreateTable
CREATE TABLE [dbo].[livraisons] (
    [livraison_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [commande_id] INT NOT NULL,
    [adresse] NVARCHAR(300) NOT NULL,
    [livreur_id] INT,
    [statut] VARCHAR(16) NOT NULL CONSTRAINT [livraisons_statut_df] DEFAULT 'PLANIFIEE',
    [frais] DECIMAL(18,2) NOT NULL CONSTRAINT [livraisons_frais_df] DEFAULT 0,
    [prevue_le] DATETIME2,
    [livree_le] DATETIME2,
    [observations] NVARCHAR(500),
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [livraisons_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [livraisons_pkey] PRIMARY KEY CLUSTERED ([livraison_id])
);

-- CreateTable
CREATE TABLE [dbo].[imprimantes] (
    [imprimante_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [agence_id] INT NOT NULL,
    [nom] NVARCHAR(120) NOT NULL,
    [usage] VARCHAR(10) NOT NULL CONSTRAINT [imprimantes_usage_df] DEFAULT 'TICKET',
    [type_connexion] VARCHAR(20) NOT NULL,
    [adresse] NVARCHAR(200),
    [largeur_papier] INT NOT NULL CONSTRAINT [imprimantes_largeur_papier_df] DEFAULT 80,
    [par_defaut] BIT NOT NULL CONSTRAINT [imprimantes_par_defaut_df] DEFAULT 0,
    [actif] BIT NOT NULL CONSTRAINT [imprimantes_actif_df] DEFAULT 1,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [imprimantes_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [imprimantes_pkey] PRIMARY KEY CLUSTERED ([imprimante_id])
);

-- CreateTable
CREATE TABLE [dbo].[impressions] (
    [impression_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [imprimante_id] INT,
    [commande_id] INT,
    [type_document] VARCHAR(24) NOT NULL,
    [reference_id] VARCHAR(80),
    [statut] VARCHAR(10) NOT NULL CONSTRAINT [impressions_statut_df] DEFAULT 'EN_ATTENTE',
    [numero_copie] INT NOT NULL CONSTRAINT [impressions_numero_copie_df] DEFAULT 1,
    [impression_originale_id] INT,
    [message_erreur] NVARCHAR(500),
    [demandee_par] INT NOT NULL,
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [impressions_cree_le_df] DEFAULT sysutcdatetime(),
    [imprime_le] DATETIME2,
    CONSTRAINT [impressions_pkey] PRIMARY KEY CLUSTERED ([impression_id])
);

-- CreateTable
CREATE TABLE [dbo].[journal_audit] (
    [journal_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT,
    [utilisateur_id] INT,
    [action] NVARCHAR(80) NOT NULL,
    [entite] NVARCHAR(80) NOT NULL,
    [entite_id] NVARCHAR(80),
    [details] NVARCHAR(max),
    [adresse_ip] VARCHAR(64),
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [journal_audit_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [journal_audit_pkey] PRIMARY KEY CLUSTERED ([journal_id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [abonnements_pressing_id_statut_fin_le_idx] ON [dbo].[abonnements]([pressing_id], [statut], [fin_le]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [utilisateurs_pressing_id_idx] ON [dbo].[utilisateurs]([pressing_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [jetons_renouvellement_utilisateur_id_idx] ON [dbo].[jetons_renouvellement]([utilisateur_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [clients_pressing_id_telephone_idx] ON [dbo].[clients]([pressing_id], [telephone]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [clients_pressing_id_nom_complet_idx] ON [dbo].[clients]([pressing_id], [nom_complet]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [tarifs_pressing_id_type_vetement_id_prestation_id_valide_jusqu_au_idx] ON [dbo].[tarifs]([pressing_id], [type_vetement_id], [prestation_id], [valide_jusqu_au]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [commandes_pressing_id_statut_retrait_prevu_le_idx] ON [dbo].[commandes]([pressing_id], [statut], [retrait_prevu_le]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [commandes_pressing_id_agence_id_depose_le_idx] ON [dbo].[commandes]([pressing_id], [agence_id], [depose_le]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [commandes_pressing_id_client_id_idx] ON [dbo].[commandes]([pressing_id], [client_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [commandes_supplements_pressing_id_commande_id_idx] ON [dbo].[commandes_supplements]([pressing_id], [commande_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [vetements_pressing_id_commande_id_statut_idx] ON [dbo].[vetements]([pressing_id], [commande_id], [statut]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [vetements_pressing_id_statut_idx] ON [dbo].[vetements]([pressing_id], [statut]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [qr_codes_pressing_id_commande_id_idx] ON [dbo].[qr_codes]([pressing_id], [commande_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [qr_codes_pressing_id_vetement_id_idx] ON [dbo].[qr_codes]([pressing_id], [vetement_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [evenements_production_pressing_id_vetement_id_survenu_le_idx] ON [dbo].[evenements_production]([pressing_id], [vetement_id], [survenu_le] DESC);

-- CreateIndex
CREATE NONCLUSTERED INDEX [photos_pressing_id_vetement_id_idx] ON [dbo].[photos]([pressing_id], [vetement_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [sessions_caisse_pressing_id_agence_id_utilisateur_id_statut_idx] ON [dbo].[sessions_caisse]([pressing_id], [agence_id], [utilisateur_id], [statut]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [paiements_pressing_id_commande_id_paye_le_idx] ON [dbo].[paiements]([pressing_id], [commande_id], [paye_le]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [paiements_pressing_id_paye_le_idx] ON [dbo].[paiements]([pressing_id], [paye_le]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [reclamations_pressing_id_statut_cree_le_idx] ON [dbo].[reclamations]([pressing_id], [statut], [cree_le]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [livraisons_pressing_id_livreur_id_statut_idx] ON [dbo].[livraisons]([pressing_id], [livreur_id], [statut]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [impressions_pressing_id_commande_id_type_document_idx] ON [dbo].[impressions]([pressing_id], [commande_id], [type_document]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [journal_audit_pressing_id_cree_le_idx] ON [dbo].[journal_audit]([pressing_id], [cree_le] DESC);

-- CreateIndex
CREATE NONCLUSTERED INDEX [journal_audit_entite_entite_id_idx] ON [dbo].[journal_audit]([entite], [entite_id]);

-- AddForeignKey
ALTER TABLE [dbo].[abonnements] ADD CONSTRAINT [abonnements_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[abonnements] ADD CONSTRAINT [abonnements_formule_id_fkey] FOREIGN KEY ([formule_id]) REFERENCES [dbo].[formules_abonnement]([formule_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[agences] ADD CONSTRAINT [agences_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[utilisateurs] ADD CONSTRAINT [utilisateurs_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[utilisateurs_agences] ADD CONSTRAINT [utilisateurs_agences_utilisateur_id_fkey] FOREIGN KEY ([utilisateur_id]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[utilisateurs_agences] ADD CONSTRAINT [utilisateurs_agences_agence_id_fkey] FOREIGN KEY ([agence_id]) REFERENCES [dbo].[agences]([agence_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[roles] ADD CONSTRAINT [roles_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[utilisateurs_roles] ADD CONSTRAINT [utilisateurs_roles_utilisateur_id_fkey] FOREIGN KEY ([utilisateur_id]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[utilisateurs_roles] ADD CONSTRAINT [utilisateurs_roles_role_id_fkey] FOREIGN KEY ([role_id]) REFERENCES [dbo].[roles]([role_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[roles_permissions] ADD CONSTRAINT [roles_permissions_role_id_fkey] FOREIGN KEY ([role_id]) REFERENCES [dbo].[roles]([role_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[roles_permissions] ADD CONSTRAINT [roles_permissions_permission_id_fkey] FOREIGN KEY ([permission_id]) REFERENCES [dbo].[permissions]([permission_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[jetons_renouvellement] ADD CONSTRAINT [jetons_renouvellement_utilisateur_id_fkey] FOREIGN KEY ([utilisateur_id]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[clients] ADD CONSTRAINT [clients_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[types_vetements] ADD CONSTRAINT [types_vetements_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[prestations] ADD CONSTRAINT [prestations_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[tarifs] ADD CONSTRAINT [tarifs_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[tarifs] ADD CONSTRAINT [tarifs_type_vetement_id_fkey] FOREIGN KEY ([type_vetement_id]) REFERENCES [dbo].[types_vetements]([type_vetement_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[tarifs] ADD CONSTRAINT [tarifs_prestation_id_fkey] FOREIGN KEY ([prestation_id]) REFERENCES [dbo].[prestations]([prestation_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[supplements] ADD CONSTRAINT [supplements_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[compteurs_commandes] ADD CONSTRAINT [compteurs_commandes_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[compteurs_commandes] ADD CONSTRAINT [compteurs_commandes_agence_id_fkey] FOREIGN KEY ([agence_id]) REFERENCES [dbo].[agences]([agence_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[commandes] ADD CONSTRAINT [commandes_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[commandes] ADD CONSTRAINT [commandes_agence_id_fkey] FOREIGN KEY ([agence_id]) REFERENCES [dbo].[agences]([agence_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[commandes] ADD CONSTRAINT [commandes_client_id_fkey] FOREIGN KEY ([client_id]) REFERENCES [dbo].[clients]([client_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[commandes] ADD CONSTRAINT [commandes_cree_par_fkey] FOREIGN KEY ([cree_par]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[commandes_supplements] ADD CONSTRAINT [commandes_supplements_commande_id_fkey] FOREIGN KEY ([commande_id]) REFERENCES [dbo].[commandes]([commande_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[commandes_supplements] ADD CONSTRAINT [commandes_supplements_supplement_id_fkey] FOREIGN KEY ([supplement_id]) REFERENCES [dbo].[supplements]([supplement_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [vetements_commande_id_fkey] FOREIGN KEY ([commande_id]) REFERENCES [dbo].[commandes]([commande_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [vetements_type_vetement_id_fkey] FOREIGN KEY ([type_vetement_id]) REFERENCES [dbo].[types_vetements]([type_vetement_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [vetements_prestation_id_fkey] FOREIGN KEY ([prestation_id]) REFERENCES [dbo].[prestations]([prestation_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [vetements_remis_par_fkey] FOREIGN KEY ([remis_par]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[qr_codes] ADD CONSTRAINT [qr_codes_vetement_id_fkey] FOREIGN KEY ([vetement_id]) REFERENCES [dbo].[vetements]([vetement_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[qr_codes] ADD CONSTRAINT [qr_codes_commande_id_fkey] FOREIGN KEY ([commande_id]) REFERENCES [dbo].[commandes]([commande_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[evenements_production] ADD CONSTRAINT [evenements_production_vetement_id_fkey] FOREIGN KEY ([vetement_id]) REFERENCES [dbo].[vetements]([vetement_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[evenements_production] ADD CONSTRAINT [evenements_production_utilisateur_id_fkey] FOREIGN KEY ([utilisateur_id]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[evenements_production] ADD CONSTRAINT [evenements_production_agence_id_fkey] FOREIGN KEY ([agence_id]) REFERENCES [dbo].[agences]([agence_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[photos] ADD CONSTRAINT [photos_vetement_id_fkey] FOREIGN KEY ([vetement_id]) REFERENCES [dbo].[vetements]([vetement_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[photos] ADD CONSTRAINT [photos_reclamation_id_fkey] FOREIGN KEY ([reclamation_id]) REFERENCES [dbo].[reclamations]([reclamation_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[photos] ADD CONSTRAINT [photos_cree_par_fkey] FOREIGN KEY ([cree_par]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[sessions_caisse] ADD CONSTRAINT [sessions_caisse_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[sessions_caisse] ADD CONSTRAINT [sessions_caisse_agence_id_fkey] FOREIGN KEY ([agence_id]) REFERENCES [dbo].[agences]([agence_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[sessions_caisse] ADD CONSTRAINT [sessions_caisse_utilisateur_id_fkey] FOREIGN KEY ([utilisateur_id]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[paiements] ADD CONSTRAINT [paiements_commande_id_fkey] FOREIGN KEY ([commande_id]) REFERENCES [dbo].[commandes]([commande_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[paiements] ADD CONSTRAINT [paiements_session_caisse_id_fkey] FOREIGN KEY ([session_caisse_id]) REFERENCES [dbo].[sessions_caisse]([session_caisse_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[paiements] ADD CONSTRAINT [paiements_recu_par_fkey] FOREIGN KEY ([recu_par]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[cles_idempotence] ADD CONSTRAINT [cles_idempotence_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reclamations] ADD CONSTRAINT [reclamations_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reclamations] ADD CONSTRAINT [reclamations_agence_id_fkey] FOREIGN KEY ([agence_id]) REFERENCES [dbo].[agences]([agence_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reclamations] ADD CONSTRAINT [reclamations_commande_id_fkey] FOREIGN KEY ([commande_id]) REFERENCES [dbo].[commandes]([commande_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reclamations] ADD CONSTRAINT [reclamations_vetement_id_fkey] FOREIGN KEY ([vetement_id]) REFERENCES [dbo].[vetements]([vetement_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reclamations] ADD CONSTRAINT [reclamations_responsable_id_fkey] FOREIGN KEY ([responsable_id]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[reclamations] ADD CONSTRAINT [reclamations_cree_par_fkey] FOREIGN KEY ([cree_par]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[livraisons] ADD CONSTRAINT [livraisons_commande_id_fkey] FOREIGN KEY ([commande_id]) REFERENCES [dbo].[commandes]([commande_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[livraisons] ADD CONSTRAINT [livraisons_livreur_id_fkey] FOREIGN KEY ([livreur_id]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[imprimantes] ADD CONSTRAINT [imprimantes_pressing_id_fkey] FOREIGN KEY ([pressing_id]) REFERENCES [dbo].[pressings]([pressing_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[imprimantes] ADD CONSTRAINT [imprimantes_agence_id_fkey] FOREIGN KEY ([agence_id]) REFERENCES [dbo].[agences]([agence_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[impressions] ADD CONSTRAINT [impressions_imprimante_id_fkey] FOREIGN KEY ([imprimante_id]) REFERENCES [dbo].[imprimantes]([imprimante_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[impressions] ADD CONSTRAINT [impressions_commande_id_fkey] FOREIGN KEY ([commande_id]) REFERENCES [dbo].[commandes]([commande_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[impressions] ADD CONSTRAINT [impressions_demandee_par_fkey] FOREIGN KEY ([demandee_par]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
