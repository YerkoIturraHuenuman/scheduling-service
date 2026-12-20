import { EntityManager } from 'typeorm';
import { readCsv, readJson } from './csv';
import { Seeder } from './seeder';

export const centrosUsuariosSeeder: Seeder = {
  name: 'centros-usuarios',
  async run(manager: EntityManager): Promise<number> {
    const centros = readCsv('centros.csv');
    await manager.query(
      `INSERT INTO centros (id, nombre, codigo_deis, region_codigo, comuna_codigo)
       SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::int[], $5::int[])
       ON CONFLICT (id) DO UPDATE SET nombre = EXCLUDED.nombre, codigo_deis = EXCLUDED.codigo_deis,
         region_codigo = EXCLUDED.region_codigo, comuna_codigo = EXCLUDED.comuna_codigo`,
      [
        centros.map((c) => c.centro_id),
        centros.map((c) => c.nombre),
        centros.map((c) => c.codigo_deis),
        centros.map((c) => Number(c.region_codigo)),
        centros.map((c) => Number(c.comuna_codigo)),
      ],
    );

    const usuarios = readJson<Array<{ id: string; nombre: string; rol: string; centro_id: string }>>(
      'extras/usuarios.json',
    );
    await manager.query(
      `INSERT INTO usuarios (id, nombre, rol, centro_id)
       SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[])
       ON CONFLICT (id) DO UPDATE SET nombre = EXCLUDED.nombre, rol = EXCLUDED.rol, centro_id = EXCLUDED.centro_id`,
      [usuarios.map((u) => u.id), usuarios.map((u) => u.nombre), usuarios.map((u) => u.rol), usuarios.map((u) => u.centro_id)],
    );
    return centros.length + usuarios.length;
  },
};
