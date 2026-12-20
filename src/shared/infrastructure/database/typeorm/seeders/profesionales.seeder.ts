import { EntityManager } from 'typeorm';
import { readCsv, readJson } from './csv';
import { Seeder } from './seeder';

/** Los profesionales se derivan de agenda.csv (id, box y especialidad). Todas las citas son del centro CEN-01 (ver LEEME.txt). */
export const profesionalesSeeder: Seeder = {
  name: 'profesionales',
  async run(manager: EntityManager): Promise<number> {
    const nombres = new Map(
      readJson<Array<{ id: string; nombre: string }>>('extras/profesionales.json').map((p) => [p.id, p.nombre]),
    );
    const unicos = new Map<string, { box: string; esp: number }>();
    for (const c of readCsv('agenda.csv')) {
      unicos.set(c.profesional_id, { box: c.box, esp: Number(c.especialidad_codigo) });
    }
    const ids = [...unicos.keys()];
    await manager.query(
      `INSERT INTO profesionales (id, nombre, centro_id, especialidad_codigo, box_habitual)
       SELECT id, nombre, 'CEN-01', esp, box
         FROM unnest($1::text[], $2::text[], $3::int[], $4::text[]) AS t(id, nombre, esp, box)
       ON CONFLICT (id) DO UPDATE SET nombre = EXCLUDED.nombre, especialidad_codigo = EXCLUDED.especialidad_codigo,
         box_habitual = EXCLUDED.box_habitual`,
      [
        ids,
        ids.map((id) => nombres.get(id) ?? id),
        ids.map((id) => unicos.get(id)!.esp),
        ids.map((id) => unicos.get(id)!.box),
      ],
    );
    return ids.length;
  },
};
