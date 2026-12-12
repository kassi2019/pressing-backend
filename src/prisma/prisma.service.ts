/**
 * =============================================================================
 * SERVICE D'ACCÈS À LA BASE DE DONNÉES (bd_pressing)
 * =============================================================================
 * Prisma permet de lire et d'écrire dans SQL Server sans écrire de SQL.
 * Pour l'utiliser dans un service :
 *
 *     constructor(private prisma: PrismaService) {}
 *     this.prisma.agence.findMany({ where: { pressingId } });
 *
 * Les noms disponibles (agence, commande, vetement...) sont les "model" du
 * fichier prisma/schema.prisma.
 *
 * ⚠ Isolation multi-pressings : toute requête métier DOIT filtrer sur le
 *   pressingId de l'utilisateur connecté (utilisateur.pressingId), jamais sur
 *   une valeur envoyée par le navigateur.
 * =============================================================================
 */
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
