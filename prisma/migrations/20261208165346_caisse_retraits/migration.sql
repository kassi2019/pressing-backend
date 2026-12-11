BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[paiements] ADD [montant_recu] DECIMAL(18,2);

-- AlterTable
ALTER TABLE [dbo].[vetements] ADD [retrait_id] INT;

-- CreateTable
CREATE TABLE [dbo].[retraits] (
    [retrait_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [commande_id] INT NOT NULL,
    [agence_id] INT NOT NULL,
    [remis_par] INT NOT NULL,
    [retiree_par] NVARCHAR(160),
    [remis_le] DATETIME2 NOT NULL CONSTRAINT [retraits_remis_le_df] DEFAULT sysutcdatetime(),
    [paiement_id] INT,
    [solde_restant] DECIMAL(18,2) NOT NULL CONSTRAINT [retraits_solde_restant_df] DEFAULT 0,
    [motif_credit] NVARCHAR(300),
    [mode] VARCHAR(12) NOT NULL CONSTRAINT [retraits_mode_df] DEFAULT 'COMPTOIR',
    CONSTRAINT [retraits_pkey] PRIMARY KEY CLUSTERED ([retrait_id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [retraits_pressing_id_commande_id_idx] ON [dbo].[retraits]([pressing_id], [commande_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [retraits_pressing_id_remis_le_idx] ON [dbo].[retraits]([pressing_id], [remis_le]);

-- AddForeignKey
ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [vetements_retrait_id_fkey] FOREIGN KEY ([retrait_id]) REFERENCES [dbo].[retraits]([retrait_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[retraits] ADD CONSTRAINT [retraits_commande_id_fkey] FOREIGN KEY ([commande_id]) REFERENCES [dbo].[commandes]([commande_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[retraits] ADD CONSTRAINT [retraits_agence_id_fkey] FOREIGN KEY ([agence_id]) REFERENCES [dbo].[agences]([agence_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[retraits] ADD CONSTRAINT [retraits_remis_par_fkey] FOREIGN KEY ([remis_par]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[retraits] ADD CONSTRAINT [retraits_paiement_id_fkey] FOREIGN KEY ([paiement_id]) REFERENCES [dbo].[paiements]([paiement_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Règles métier (ajoutées à la main ; EXEC car les colonnes sont créées dans ce même lot)
-- Espèces : la somme reçue couvre le montant (la différence est la monnaie rendue)
EXEC('ALTER TABLE [dbo].[paiements] ADD CONSTRAINT [CK_paiements_montant_recu]
    CHECK ([montant_recu] IS NULL OR ([moyen] = ''ESPECES'' AND [montant_recu] >= [montant]))');
-- Retrait : un solde restant dû exige un motif d'autorisation (RG-008)
EXEC('ALTER TABLE [dbo].[retraits] ADD CONSTRAINT [CK_retraits_solde]
    CHECK ([solde_restant] >= 0 AND ([solde_restant] = 0 OR [motif_credit] IS NOT NULL))');
EXEC('ALTER TABLE [dbo].[retraits] ADD CONSTRAINT [CK_retraits_mode] CHECK ([mode] IN (''COMPTOIR'',''LIVRAISON''))');
-- RG-009 : un vêtement « remis » est toujours rattaché au retrait qui l'a rendu
EXEC('ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [CK_vetements_remis_retrait]
    CHECK ([statut] <> ''DELIVERED'' OR [retrait_id] IS NOT NULL)');
EXEC('CREATE NONCLUSTERED INDEX [IX_vetements_retrait] ON [dbo].[vetements]([retrait_id]) WHERE [retrait_id] IS NOT NULL');
-- Historique de production : nouvelle source « RETRAIT »
ALTER TABLE [dbo].[evenements_production] DROP CONSTRAINT [CK_evenements_production_source];
ALTER TABLE [dbo].[evenements_production] ADD CONSTRAINT [CK_evenements_production_source]
    CHECK ([source] IN ('SCAN','MANUEL','RETRAIT'));

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
