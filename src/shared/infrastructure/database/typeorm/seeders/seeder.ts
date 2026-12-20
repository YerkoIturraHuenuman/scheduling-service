import { EntityManager } from 'typeorm';

/** Un seeder carga un archivo de datos de forma idempotente (ON CONFLICT). */
export interface Seeder {
  name: string;
  run(manager: EntityManager): Promise<number>;
}
