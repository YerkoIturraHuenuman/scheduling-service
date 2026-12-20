import { readCsv, readJson } from './csv';
import { Seeder } from './seeder';

/** Los profesionales se derivan de agenda.csv (id, box y especialidad). Todas las citas son del centro CEN-01 (ver LEEME.txt). */
export const profesionalesSeeder: Seeder = {
  name: 'profesionales',
  async run(tx) {
    const nombres = new Map(
      readJson<Array<{ id: string; nombre: string }>>('extras/profesionales.json').map((p) => [p.id, p.nombre]),
    );
    const unicos = new Map<string, { box: string; esp: number }>();
    for (const c of readCsv('agenda.csv')) {
      unicos.set(c.profesional_id, { box: c.box, esp: Number(c.especialidad_codigo) });
    }
    for (const [id, { box, esp }] of unicos) {
      const datos = { nombre: nombres.get(id) ?? id, especialidadCodigo: esp, boxHabitual: box };
      await tx.profesional.upsert({ where: { id }, create: { id, centroId: 'CEN-01', ...datos }, update: datos });
    }
    return unicos.size;
  },
};
