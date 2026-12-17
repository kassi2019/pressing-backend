BEGIN TRY

BEGIN TRAN;

-- =============================================================================
-- OFFRE COMMERCIALE (courrier pressing/Offre_commerciale_PRESSING_SMART_CI.docx)
--   - frais d'acquisition payés une fois + abonnement par période (2 mois) ;
--   - fonctionnalités incluses selon le forfait (STARTER, BUSINESS, PREMIUM).
-- =============================================================================

-- Les contraintes portent sur prix_mensuel : retirées le temps du renommage
ALTER TABLE [dbo].[formules_abonnement] DROP CONSTRAINT [CK_formules_conditions];
ALTER TABLE [dbo].[abonnements] DROP CONSTRAINT [CK_abonnements_conditions];

-- Le prix n'est plus mensuel : c'est le prix d'une période (duree_mois)
EXEC sp_rename 'dbo.formules_abonnement.prix_mensuel', 'prix_abonnement', 'COLUMN';
EXEC sp_rename 'dbo.formules_abonnement_prix_mensuel_df', 'formules_abonnement_prix_abonnement_df', 'OBJECT';
EXEC sp_rename 'dbo.abonnements.prix_mensuel', 'prix_abonnement', 'COLUMN';
EXEC sp_rename 'dbo.abonnements_prix_mensuel_df', 'abonnements_prix_abonnement_df', 'OBJECT';

ALTER TABLE [dbo].[formules_abonnement] ADD
    [duree_mois] INT NOT NULL CONSTRAINT [formules_abonnement_duree_mois_df] DEFAULT 2,
    [frais_acquisition] DECIMAL(18,2) NOT NULL CONSTRAINT [formules_abonnement_frais_acquisition_df] DEFAULT 0,
    [fonctionnalites] VARCHAR(500) NOT NULL CONSTRAINT [formules_abonnement_fonctionnalites_df] DEFAULT '';

ALTER TABLE [dbo].[abonnements] ADD
    [duree_mois] INT NOT NULL CONSTRAINT [abonnements_duree_mois_df] DEFAULT 2,
    [frais_acquisition] DECIMAL(18,2) NOT NULL CONSTRAINT [abonnements_frais_acquisition_df] DEFAULT 0,
    [fonctionnalites] VARCHAR(500) NOT NULL CONSTRAINT [abonnements_fonctionnalites_df] DEFAULT '';

-- Formules et abonnements existants : ils étaient mensuels et donnaient accès à
-- tout. On le garde : rien ne change pour les pressings déjà abonnés.
EXEC('UPDATE [dbo].[formules_abonnement] SET [duree_mois] = 1, [fonctionnalites] = ''TABLEAU_DE_BORD,RAPPORTS,RECLAMATIONS,LIVRAISONS''');
EXEC('UPDATE [dbo].[abonnements] SET [duree_mois] = 1, [fonctionnalites] = ''TABLEAU_DE_BORD,RAPPORTS,RECLAMATIONS,LIVRAISONS''');

-- Anciennes formules de démonstration : plus proposées (restent valables pour
-- les pressings qui les ont), remplacées par les forfaits de l'offre
EXEC('UPDATE [dbo].[formules_abonnement] SET [actif] = 0 WHERE [code] IN (''ESSENTIEL'',''PRO'',''ENTREPRISE'')');

-- Forfaits de l'offre commerciale (créés s'ils n'existent pas)
EXEC('
MERGE [dbo].[formules_abonnement] AS cible
USING (VALUES
    (''STARTER'',   N''Starter'',             150000, 15000, 2, '''',                                              1),
    (''BUSINESS'',  N''Business'',            200000, 25000, 2, ''TABLEAU_DE_BORD,RAPPORTS,RECLAMATIONS'',         1),
    (''PREMIUM'',   N''Premium'',             300000, 40000, 2, ''TABLEAU_DE_BORD,RAPPORTS,RECLAMATIONS,LIVRAISONS'', NULL),
    (''LANCEMENT'', N''Offre de lancement'',  150000, 25000, 2, ''TABLEAU_DE_BORD,RAPPORTS,RECLAMATIONS'',         1)
) AS source ([code], [libelle], [frais_acquisition], [prix_abonnement], [duree_mois], [fonctionnalites], [max_agences])
ON cible.[code] = source.[code]
WHEN NOT MATCHED THEN
    INSERT ([code], [libelle], [frais_acquisition], [prix_abonnement], [duree_mois], [fonctionnalites], [max_agences])
    VALUES (source.[code], source.[libelle], source.[frais_acquisition], source.[prix_abonnement], source.[duree_mois], source.[fonctionnalites], source.[max_agences]);
');

-- Montants positifs, durée de 1 à 24 mois, limites positives (null = illimité)
EXEC('ALTER TABLE [dbo].[formules_abonnement] ADD CONSTRAINT [CK_formules_conditions] CHECK (
        [prix_abonnement] >= 0 AND [frais_acquisition] >= 0 AND [duree_mois] BETWEEN 1 AND 24
        AND ([max_agences] IS NULL OR [max_agences] > 0)
        AND ([max_utilisateurs] IS NULL OR [max_utilisateurs] > 0)
        AND ([max_commandes_par_mois] IS NULL OR [max_commandes_par_mois] > 0))');
EXEC('ALTER TABLE [dbo].[abonnements] ADD CONSTRAINT [CK_abonnements_conditions] CHECK (
        [prix_abonnement] >= 0 AND [frais_acquisition] >= 0 AND [duree_mois] BETWEEN 1 AND 24
        AND ([max_agences] IS NULL OR [max_agences] > 0)
        AND ([max_utilisateurs] IS NULL OR [max_utilisateurs] > 0)
        AND ([max_commandes_par_mois] IS NULL OR [max_commandes_par_mois] > 0))');

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
