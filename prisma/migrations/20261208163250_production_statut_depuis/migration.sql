BEGIN TRY

BEGIN TRAN;

-- DropIndex
DROP INDEX [vetements_pressing_id_statut_idx] ON [dbo].[vetements];

-- AlterTable
ALTER TABLE [dbo].[vetements] ADD [statut_depuis] DATETIME2 NOT NULL CONSTRAINT [vetements_statut_depuis_df] DEFAULT sysutcdatetime();

-- Vêtements existants : date de leur dernier changement de statut (historique)
EXEC('UPDATE v SET v.statut_depuis = COALESCE(
        (SELECT MAX(e.survenu_le) FROM [dbo].[evenements_production] e
          WHERE e.vetement_id = v.vetement_id AND (e.ancien_statut IS NULL OR e.ancien_statut <> e.nouveau_statut)),
        v.cree_le)
      FROM [dbo].[vetements] v');

-- Un vêtement bloqué (incident) a toujours un motif (cahier §4.3)
EXEC('ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [CK_vetements_motif_blocage]
        CHECK ([statut] <> ''ON_HOLD'' OR [motif_blocage] IS NOT NULL)');

-- CreateIndex
CREATE NONCLUSTERED INDEX [vetements_pressing_id_statut_statut_depuis_idx] ON [dbo].[vetements]([pressing_id], [statut], [statut_depuis]);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
