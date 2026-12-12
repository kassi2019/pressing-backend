BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[photos] ADD [legende] NVARCHAR(200),
[taille_octets] INT;

-- CreateTable
CREATE TABLE [dbo].[suivis_reclamations] (
    [suivi_id] INT NOT NULL IDENTITY(1,1),
    [pressing_id] INT NOT NULL,
    [reclamation_id] INT NOT NULL,
    [utilisateur_id] INT NOT NULL,
    [ancien_statut] VARCHAR(16),
    [nouveau_statut] VARCHAR(16),
    [commentaire] NVARCHAR(1000),
    [cree_le] DATETIME2 NOT NULL CONSTRAINT [suivis_reclamations_cree_le_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [suivis_reclamations_pkey] PRIMARY KEY CLUSTERED ([suivi_id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [suivis_reclamations_pressing_id_reclamation_id_cree_le_idx] ON [dbo].[suivis_reclamations]([pressing_id], [reclamation_id], [cree_le]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [photos_pressing_id_reclamation_id_idx] ON [dbo].[photos]([pressing_id], [reclamation_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [reclamations_pressing_id_commande_id_idx] ON [dbo].[reclamations]([pressing_id], [commande_id]);

-- AddForeignKey
ALTER TABLE [dbo].[suivis_reclamations] ADD CONSTRAINT [suivis_reclamations_reclamation_id_fkey] FOREIGN KEY ([reclamation_id]) REFERENCES [dbo].[reclamations]([reclamation_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[suivis_reclamations] ADD CONSTRAINT [suivis_reclamations_utilisateur_id_fkey] FOREIGN KEY ([utilisateur_id]) REFERENCES [dbo].[utilisateurs]([utilisateur_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ===== Règles métier (ajoutées à la main) =====
-- Types de réclamation (cahier §4.5)
ALTER TABLE [dbo].[reclamations] ADD CONSTRAINT [CK_reclamations_type]
    CHECK ([type] IN ('DOMMAGE','PERTE','RETARD','QUALITE','FACTURATION','AUTRE'));
-- Une réclamation résolue, rejetée ou clôturée porte une décision
ALTER TABLE [dbo].[reclamations] ADD CONSTRAINT [CK_reclamations_decision]
    CHECK ([statut] IN ('OUVERTE','EN_COURS') OR [decision] IS NOT NULL);
-- §10.3 : une seule réclamation active (ouverte ou en cours) par commande
CREATE UNIQUE INDEX [UX_reclamations_active] ON [dbo].[reclamations]([commande_id])
    WHERE [statut] IN ('OUVERTE','EN_COURS');

ALTER TABLE [dbo].[suivis_reclamations] ADD CONSTRAINT [CK_suivis_reclamations_statuts]
    CHECK (([ancien_statut] IS NULL OR [ancien_statut] IN ('OUVERTE','EN_COURS','RESOLUE','REJETEE','CLOTUREE'))
       AND ([nouveau_statut] IS NULL OR [nouveau_statut] IN ('OUVERTE','EN_COURS','RESOLUE','REJETEE','CLOTUREE')));

-- Photos : type connu, et rattachée à un vêtement ou à une réclamation
ALTER TABLE [dbo].[photos] ADD CONSTRAINT [CK_photos_type] CHECK ([type] IN ('RECEPTION','DEFAUT','RECLAMATION','REMISE'));
ALTER TABLE [dbo].[photos] ADD CONSTRAINT [CK_photos_rattachement] CHECK ([vetement_id] IS NOT NULL OR [reclamation_id] IS NOT NULL);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
