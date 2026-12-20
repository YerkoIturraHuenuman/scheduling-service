import { EntityManager } from 'typeorm';
import { readCsv } from './csv';
import { Seeder } from './seeder';

export const listaEsperaSeeder: Seeder = {
  name: 'lista-espera',
  async run(manager: EntityManager): Promise<number> {
    const filas = readCsv('lista_espera.csv');
    await manager.query(
      `INSERT INTO lista_espera (paciente_id, tipo_identificador, especialidad_codigo, centro_id, prioridad, fecha_ingreso)
       SELECT * FROM unnest($1::text[], $2::int[], $3::int[], $4::text[], $5::text[], $6::date[])
       ON CONFLICT (paciente_id, especialidad_codigo, centro_id)
       DO UPDATE SET prioridad = EXCLUDED.prioridad, fecha_ingreso = EXCLUDED.fecha_ingreso`,
      [
        filas.map((f) => f.paciente_id),
        filas.map((f) => Number(f.tipo_identificador)),
        filas.map((f) => Number(f.especialidad_codigo)),
        filas.map((f) => f.centro_id),
        filas.map((f) => f.prioridad),
        filas.map((f) => f.fecha_ingreso),
      ],
    );
    return filas.length;
  },
};
