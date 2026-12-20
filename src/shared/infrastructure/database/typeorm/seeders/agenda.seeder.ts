import { EntityManager } from 'typeorm';
import { readCsv } from './csv';
import { Seeder } from './seeder';

/** agenda.csv -> citas. Todas las citas del paquete son del centro CEN-01 (LEEME.txt). */
export const agendaSeeder: Seeder = {
  name: 'agenda',
  async run(manager: EntityManager): Promise<number> {
    const filas = readCsv('agenda.csv');
    await manager.query(
      `INSERT INTO citas (id, centro_id, profesional_id, box, especialidad_codigo, tipo_consulta_codigo,
                          paciente_id, tipo_identificador, inicio, duracion_min, estado)
       SELECT id, 'CEN-01', prof, box, esp, tipo, pac, tid, inicio::timestamp, dur, estado
         FROM unnest($1::text[], $2::text[], $3::text[], $4::int[], $5::int[], $6::text[], $7::int[],
                     $8::text[], $9::int[], $10::text[])
              AS t(id, prof, box, esp, tipo, pac, tid, inicio, dur, estado)
       ON CONFLICT (id) DO UPDATE SET estado = EXCLUDED.estado, inicio = EXCLUDED.inicio,
         duracion_min = EXCLUDED.duracion_min, box = EXCLUDED.box`,
      [
        filas.map((f) => f.cita_id),
        filas.map((f) => f.profesional_id),
        filas.map((f) => f.box),
        filas.map((f) => Number(f.especialidad_codigo)),
        filas.map((f) => Number(f.tipo_consulta_codigo)),
        filas.map((f) => f.paciente_id),
        filas.map((f) => Number(f.tipo_identificador)),
        filas.map((f) => f.fecha_hora),
        filas.map((f) => Number(f.duracion_min)),
        filas.map((f) => f.estado),
      ],
    );
    return filas.length;
  },
};
