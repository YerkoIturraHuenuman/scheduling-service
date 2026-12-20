import { EntityManager } from 'typeorm';
import { readCsv } from './csv';
import { Seeder } from './seeder';

/**
 * historial_asistencia.csv. El archivo trae una fila exacta repetida (PAC-206, 2026-11-02, asistio):
 * la restricción UNIQUE y ON CONFLICT DO NOTHING la descartan.
 */
export const historialSeeder: Seeder = {
  name: 'historial-asistencia',
  async run(manager: EntityManager): Promise<number> {
    const filas = readCsv('historial_asistencia.csv');
    await manager.query(
      `INSERT INTO historial_asistencia (paciente_id, fecha, estado_final)
       SELECT * FROM unnest($1::text[], $2::date[], $3::text[])
       ON CONFLICT (paciente_id, fecha, estado_final) DO NOTHING`,
      [filas.map((f) => f.paciente_id), filas.map((f) => f.fecha), filas.map((f) => f.estado_final)],
    );
    return filas.length;
  },
};
