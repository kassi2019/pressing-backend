/**
 * Module Prisma. "@Global()" rend PrismaService disponible dans tous les
 * modules sans réimporter PrismaModule.
 */
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
