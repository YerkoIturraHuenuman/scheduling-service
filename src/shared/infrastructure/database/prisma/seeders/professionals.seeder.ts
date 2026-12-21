import { readCsv, readJson } from './read-data';
import { Seeder } from './seeder';

export const professionalsSeeder: Seeder = {
  name: 'professionals',
  async run(tx) {
    const names = new Map(
      readJson<Array<{ id: string; nombre: string }>>('extras/profesionales.json').map((p) => [p.id, p.nombre]),
    );
    const unique = new Map<string, { room: string; specialtyCode: number }>();
    for (const row of readCsv('agenda.csv')) {
      unique.set(row.profesional_id, { room: row.box, specialtyCode: Number(row.especialidad_codigo) });
    }
    for (const [id, { room, specialtyCode }] of unique) {
      const data = { name: names.get(id) ?? id, specialtyCode, usualRoom: room };
      await tx.professional.upsert({ where: { id }, create: { id, centerId: 'CEN-01', ...data }, update: data });
    }
    return unique.size;
  },
};
