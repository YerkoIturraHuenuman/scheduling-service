import { execFileSync } from 'node:child_process';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createCliPrisma, seedAll } from '@/shared/infrastructure/database/prisma/seed';

/** Una base nueva por ejecución: `migrate deploy` la crea si falta, así no hay que borrar ni vaciar nada con SQL. */
const TEST_DB = `${process.env.DB_NAME_TEST ?? 'agenda_test'}_${Date.now().toString(36)}_${process.pid}`;

/** Esquema desde las migraciones de Prisma (mismo camino que producción) + datos del paquete. */
export async function resetTestDatabase(): Promise<void> {
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DB_NAME: TEST_DB, DATABASE_URL: '' },
    stdio: 'pipe',
  });
  const prisma = createCliPrisma({ DB_NAME: TEST_DB });
  try {
    await seedAll(prisma, () => undefined);
  } finally {
    await prisma.$disconnect();
  }
}

export async function createTestApp(): Promise<INestApplication> {
  await resetTestDatabase();
  process.env.DB_NAME = TEST_DB;
  process.env.NODE_ENV = 'test';
  process.env.LOG_LEVEL = 'silent';
  process.env.REFERENCE_NOW = '2026-12-16T12:00:00';

  const { AppModule } = await import('@/app.module');
  const { configureApp } = await import('@/shared/infrastructure/config/configure-app');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}
