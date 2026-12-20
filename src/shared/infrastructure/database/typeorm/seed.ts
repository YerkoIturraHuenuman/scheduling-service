import { createCliDataSource } from './data-source';
import { catalogosN231Seeder } from './seeders/catalogos-n231.seeder';
import { centrosUsuariosSeeder } from './seeders/centros-usuarios.seeder';
import { profesionalesSeeder } from './seeders/profesionales.seeder';
import { Seeder } from './seeders/seeder';

/** Orden = orden de dependencias entre tablas. Cada historia agrega sus seeders aquí. */
const SEEDERS: Seeder[] = [catalogosN231Seeder, centrosUsuariosSeeder, profesionalesSeeder];

async function main(): Promise<void> {
  const dataSource = createCliDataSource();
  await dataSource.initialize();
  try {
    await dataSource.transaction(async (manager) => {
      for (const seeder of SEEDERS) {
        const n = await seeder.run(manager);
        console.log(`seed ${seeder.name}: ${n} filas`);
      }
    });
  } finally {
    await dataSource.destroy();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
