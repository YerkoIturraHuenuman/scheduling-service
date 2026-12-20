import { PrismaPg } from '@prisma/adapter-pg';
import { validateEnv } from '@/shared/infrastructure/config/env';
import { PrismaClient } from './generated/client';
import { agendaSeeder } from './seeders/agenda.seeder';
import { catalogosN231Seeder } from './seeders/catalogos-n231.seeder';
import { centrosUsuariosSeeder } from './seeders/centros-usuarios.seeder';
import { historialSeeder } from './seeders/historial.seeder';
import { listaEsperaSeeder } from './seeders/lista-espera.seeder';
import { profesionalesSeeder } from './seeders/profesionales.seeder';
import { Seeder } from './seeders/seeder';

/** Orden = orden de dependencias entre tablas. Cada historia agrega sus seeders aquí. */
export const SEEDERS: Seeder[] = [
  catalogosN231Seeder,
  centrosUsuariosSeeder,
  profesionalesSeeder,
  agendaSeeder,
  historialSeeder,
  listaEsperaSeeder,
];

/** Todo el seed en una sola transacción: o queda completo o no queda nada. */
export async function seedAll(prisma: PrismaClient, log: (msg: string) => void = console.log): Promise<void> {
  await prisma.$transaction(
    async (tx) => {
      const client = { query: (sql: string, params: unknown[] = []) => tx.$executeRawUnsafe(sql, ...params) };
      for (const seeder of SEEDERS) {
        const n = await seeder.run(client);
        log(`seed ${seeder.name}: ${n} filas`);
      }
    },
    { timeout: 120_000, maxWait: 10_000 },
  );
}

/** Cliente para CLI y pruebas: lee las variables DB_* (con `.env` si existe). */
export function createCliPrisma(sobrescribir: Partial<NodeJS.ProcessEnv> = {}): PrismaClient {
  try {
    process.loadEnvFile();
  } catch {
    /* sin .env: se usan las variables del entorno */
  }
  const env = validateEnv({ ...process.env, ...sobrescribir });
  return new PrismaClient({
    adapter: new PrismaPg({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      max: 2,
      ssl: env.DB_SSL ? { rejectUnauthorized: false } : false,
    }),
  });
}

async function main(): Promise<void> {
  const prisma = createCliPrisma();
  try {
    await seedAll(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
