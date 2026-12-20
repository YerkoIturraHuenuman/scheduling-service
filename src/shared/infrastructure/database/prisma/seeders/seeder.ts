import type { Prisma } from '../generated/client';

/** Un seeder carga un archivo de datos de forma idempotente (upsert por su llave natural). */
export interface Seeder {
  name: string;
  run(tx: Prisma.TransactionClient): Promise<number>;
}
