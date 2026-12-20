import { DataSource } from 'typeorm';
import { createCliDataSource } from './data-source';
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

export async function seedAll(dataSource: DataSource, log: (msg: string) => void = console.log): Promise<void> {
  await dataSource.transaction(async (manager) => {
    for (const seeder of SEEDERS) {
      const n = await seeder.run(manager);
      log(`seed ${seeder.name}: ${n} filas`);
    }
  });
}

async function main(): Promise<void> {
  const dataSource = createCliDataSource();
  await dataSource.initialize();
  try {
    await seedAll(dataSource);
  } finally {
    await dataSource.destroy();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
