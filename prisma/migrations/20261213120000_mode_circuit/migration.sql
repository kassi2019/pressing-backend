BEGIN TRY

BEGIN TRAN;

-- Circuit de traitement du pressing :
--   SIMPLE  : dépôt → retrait (pas d'atelier)
--   COMPLET : dépôt → atelier → prêt → retrait
-- Nouveau pressing : SIMPLE par défaut. Les pressings existants gardent
-- le circuit COMPLET qu'ils utilisaient déjà (modifiable dans « Mon pressing »).
ALTER TABLE [dbo].[pressings] ADD [mode_circuit] VARCHAR(10) NOT NULL CONSTRAINT [pressings_mode_circuit_df] DEFAULT 'SIMPLE';

-- EXEC : la colonne n'existe pas encore à la compilation du lot
EXEC('UPDATE [dbo].[pressings] SET [mode_circuit] = ''COMPLET''');
EXEC('ALTER TABLE [dbo].[pressings] ADD CONSTRAINT [CK_pressings_mode_circuit] CHECK ([mode_circuit] IN (''SIMPLE'',''COMPLET''))');

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
