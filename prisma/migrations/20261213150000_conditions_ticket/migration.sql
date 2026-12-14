BEGIN TRY

BEGIN TRAN;

-- Conditions générales imprimées en bas du ticket de dépôt (réglées dans « Mon pressing »)
ALTER TABLE [dbo].[pressings] ADD [conditions_ticket] NVARCHAR(1000);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
