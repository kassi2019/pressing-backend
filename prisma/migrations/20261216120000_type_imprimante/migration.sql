BEGIN TRY

BEGIN TRAN;

-- Type d'imprimante des reçus, choisi par l'administrateur de la plateforme :
--   THERMIQUE : rouleau 80 / 58 mm (comportement actuel)
--   A4        : un reçu par demi-feuille A4 (format A5 paysage), ligne de découpe
ALTER TABLE [dbo].[pressings] ADD [type_imprimante] VARCHAR(10) NOT NULL CONSTRAINT [pressings_type_imprimante_df] DEFAULT 'THERMIQUE';
EXEC('ALTER TABLE [dbo].[pressings] ADD CONSTRAINT [CK_pressings_type_imprimante] CHECK ([type_imprimante] IN (''THERMIQUE'',''A4''))');

-- Imprimante A4 : la moitié du bas d'une feuille, une fois coupée, sert au client suivant
ALTER TABLE [dbo].[agences] ADD [demi_feuille_disponible] BIT NOT NULL CONSTRAINT [agences_demi_feuille_disponible_df] DEFAULT 0;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
