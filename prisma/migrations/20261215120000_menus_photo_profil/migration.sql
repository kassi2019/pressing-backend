BEGIN TRY

BEGIN TRAN;

-- Photo de profil de l'utilisateur (clé du fichier dans le stockage privé)
ALTER TABLE [dbo].[utilisateurs] ADD [photo_cle] NVARCHAR(300) NULL;

-- Menus affectés à un utilisateur : aucune ligne = menus selon ses rôles
CREATE TABLE [dbo].[utilisateurs_menus] (
    [utilisateur_id] INT NOT NULL,
    [menu_code] VARCHAR(40) NOT NULL,
    [pressing_id] INT,
    CONSTRAINT [utilisateurs_menus_pkey] PRIMARY KEY CLUSTERED ([utilisateur_id],[menu_code])
);

ALTER TABLE [dbo].[utilisateurs_menus] ADD CONSTRAINT [utilisateurs_menus_utilisateur_id_fkey] FOREIGN KEY ([utilisateur_id]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
