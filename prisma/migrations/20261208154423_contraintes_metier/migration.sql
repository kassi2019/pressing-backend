-- =============================================================================
-- Contraintes métier (cahier des charges §10.4 et règles RG-xxx)
-- Prisma ne sait pas déclarer les contraintes CHECK ni les index filtrés :
-- elles sont ajoutées ici à la main. Prisma ne les supprime pas lors des
-- migrations suivantes.
-- =============================================================================

-- Pressings et abonnements
ALTER TABLE [dbo].[pressings] ADD CONSTRAINT [CK_pressings_statut]
    CHECK ([statut] IN ('ACTIF','SUSPENDU','FERME'));
ALTER TABLE [dbo].[abonnements] ADD CONSTRAINT [CK_abonnements_statut]
    CHECK ([statut] IN ('ACTIF','EXPIRE','RESILIE'));
ALTER TABLE [dbo].[abonnements] ADD CONSTRAINT [CK_abonnements_dates]
    CHECK ([fin_le] IS NULL OR [fin_le] > [debut_le]);

-- Tarifs et suppléments
ALTER TABLE [dbo].[tarifs] ADD CONSTRAINT [CK_tarifs_prix] CHECK ([prix] >= 0);
ALTER TABLE [dbo].[supplements] ADD CONSTRAINT [CK_supplements_type] CHECK ([type] IN ('MONTANT','POURCENTAGE'));
ALTER TABLE [dbo].[supplements] ADD CONSTRAINT [CK_supplements_valeur] CHECK ([valeur] >= 0);

-- Commandes (RG-007 : le montant payé ne dépasse pas le montant dû)
ALTER TABLE [dbo].[commandes] ADD CONSTRAINT [CK_commandes_montants] CHECK (
    [sous_total] >= 0 AND [montant_supplements] >= 0 AND [montant_remise] >= 0
    AND [montant_total] >= 0 AND [montant_paye] >= 0 AND [montant_paye] <= [montant_total]
    AND [solde] = [montant_total] - [montant_paye]
);
ALTER TABLE [dbo].[commandes] ADD CONSTRAINT [CK_commandes_priorite] CHECK ([priorite] IN ('NORMAL','EXPRESS'));
ALTER TABLE [dbo].[commandes] ADD CONSTRAINT [CK_commandes_statut]
    CHECK ([statut] IN ('RECEIVED','IN_PROGRESS','READY','PARTIALLY_DELIVERED','DELIVERED','CANCELLED'));

-- Vêtements
ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [CK_vetements_quantite] CHECK ([quantite] > 0);
ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [CK_vetements_prix] CHECK ([prix_unitaire] >= 0 AND [montant_ligne] >= 0);
ALTER TABLE [dbo].[vetements] ADD CONSTRAINT [CK_vetements_statut] CHECK ([statut] IN (
    'RECEIVED','SORTING','QUEUED','CLEANING','DRYING','IRONING','QUALITY_CHECK',
    'PACKAGING','READY','DELIVERED','ON_HOLD','CANCELLED'));

-- QR Codes : un jeton vise soit une commande, soit un vêtement
ALTER TABLE [dbo].[qr_codes] ADD CONSTRAINT [CK_qr_codes_type] CHECK ([type] IN ('COMMANDE','VETEMENT'));
ALTER TABLE [dbo].[qr_codes] ADD CONSTRAINT [CK_qr_codes_cible] CHECK (
    ([type] = 'COMMANDE' AND [commande_id] IS NOT NULL AND [vetement_id] IS NULL)
    OR ([type] = 'VETEMENT' AND [vetement_id] IS NOT NULL AND [commande_id] IS NULL)
);
-- Un seul QR actif par commande et par vêtement
CREATE UNIQUE INDEX [UX_qr_codes_commande_actif] ON [dbo].[qr_codes]([commande_id])
    WHERE [actif] = 1 AND [commande_id] IS NOT NULL;
CREATE UNIQUE INDEX [UX_qr_codes_vetement_actif] ON [dbo].[qr_codes]([vetement_id])
    WHERE [actif] = 1 AND [vetement_id] IS NOT NULL;

-- Production
ALTER TABLE [dbo].[evenements_production] ADD CONSTRAINT [CK_evenements_production_source] CHECK ([source] IN ('SCAN','MANUEL'));

-- Paiements (montant toujours positif ; un remboursement est type = REMBOURSEMENT)
ALTER TABLE [dbo].[paiements] ADD CONSTRAINT [CK_paiements_montant] CHECK ([montant] > 0);
ALTER TABLE [dbo].[paiements] ADD CONSTRAINT [CK_paiements_type] CHECK ([type] IN ('PAIEMENT','REMBOURSEMENT'));
ALTER TABLE [dbo].[paiements] ADD CONSTRAINT [CK_paiements_moyen] CHECK ([moyen] IN ('ESPECES','MOBILE_MONEY','CARTE','AUTRE'));
ALTER TABLE [dbo].[paiements] ADD CONSTRAINT [CK_paiements_statut] CHECK ([statut] IN ('CONFIRME','ANNULE'));
-- RG-008 : un remboursement exige un motif et une autorisation
ALTER TABLE [dbo].[paiements] ADD CONSTRAINT [CK_paiements_remboursement_motif]
    CHECK ([type] = 'PAIEMENT' OR ([motif] IS NOT NULL AND [autorise_par] IS NOT NULL));

-- Caisse : une seule session ouverte par utilisateur et par agence
ALTER TABLE [dbo].[sessions_caisse] ADD CONSTRAINT [CK_sessions_caisse_statut] CHECK ([statut] IN ('OUVERTE','CLOTUREE'));
CREATE UNIQUE INDEX [UX_sessions_caisse_ouverte] ON [dbo].[sessions_caisse]([pressing_id], [agence_id], [utilisateur_id])
    WHERE [statut] = 'OUVERTE';

-- Réclamations, livraisons, impression
ALTER TABLE [dbo].[reclamations] ADD CONSTRAINT [CK_reclamations_statut]
    CHECK ([statut] IN ('OUVERTE','EN_COURS','RESOLUE','REJETEE','CLOTUREE'));
ALTER TABLE [dbo].[livraisons] ADD CONSTRAINT [CK_livraisons_statut]
    CHECK ([statut] IN ('PLANIFIEE','EN_COURS','LIVREE','ECHEC','ANNULEE'));
ALTER TABLE [dbo].[livraisons] ADD CONSTRAINT [CK_livraisons_frais] CHECK ([frais] >= 0);
ALTER TABLE [dbo].[impressions] ADD CONSTRAINT [CK_impressions_statut] CHECK ([statut] IN ('EN_ATTENTE','IMPRIME','ECHEC'));
ALTER TABLE [dbo].[impressions] ADD CONSTRAINT [CK_impressions_copie] CHECK ([numero_copie] >= 1);
ALTER TABLE [dbo].[imprimantes] ADD CONSTRAINT [CK_imprimantes_usage] CHECK ([usage] IN ('TICKET','ETIQUETTE'));
