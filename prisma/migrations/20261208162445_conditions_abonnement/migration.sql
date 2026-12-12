BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[abonnements] ADD [max_agences] INT,
[max_commandes_par_mois] INT,
[max_utilisateurs] INT,
[prix_mensuel] DECIMAL(18,2) NOT NULL CONSTRAINT [abonnements_prix_mensuel_df] DEFAULT 0;

-- Abonnements existants : on fige les conditions actuelles de leur formule
-- (EXEC : les nouvelles colonnes ne sont visibles qu'après compilation du lot)
EXEC('UPDATE a SET a.prix_mensuel = f.prix_mensuel, a.max_agences = f.max_agences,
        a.max_utilisateurs = f.max_utilisateurs, a.max_commandes_par_mois = f.max_commandes_par_mois
      FROM [dbo].[abonnements] a JOIN [dbo].[formules_abonnement] f ON f.formule_id = a.formule_id');

-- Limites positives (null = illimité)
EXEC('ALTER TABLE [dbo].[abonnements] ADD CONSTRAINT [CK_abonnements_conditions] CHECK (
        [prix_mensuel] >= 0 AND ([max_agences] IS NULL OR [max_agences] > 0)
        AND ([max_utilisateurs] IS NULL OR [max_utilisateurs] > 0)
        AND ([max_commandes_par_mois] IS NULL OR [max_commandes_par_mois] > 0))');
EXEC('ALTER TABLE [dbo].[formules_abonnement] ADD CONSTRAINT [CK_formules_conditions] CHECK (
        [prix_mensuel] >= 0 AND ([max_agences] IS NULL OR [max_agences] > 0)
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
