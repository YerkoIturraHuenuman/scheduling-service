/** Acceso mínimo a SQL que necesitan los seeders (lo implementa la transacción de Prisma). */
export interface SeedClient {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

/** Un seeder carga un archivo de datos de forma idempotente (ON CONFLICT). */
export interface Seeder {
  name: string;
  run(client: SeedClient): Promise<number>;
}
