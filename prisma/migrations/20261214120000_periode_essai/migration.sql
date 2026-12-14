BEGIN TRY

BEGIN TRAN;

-- Période d'essai d'un pressing : NULL = pas en essai (client normal).
-- Passée cette date, plus aucun utilisateur du pressing ne peut se connecter.
-- Les pressings existants ne sont pas concernés (NULL).
ALTER TABLE [dbo].[pressings] ADD [fin_essai_le] DATETIME2 NULL;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
