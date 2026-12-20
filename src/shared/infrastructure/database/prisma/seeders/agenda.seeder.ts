import { parseLocalDateTime } from '@/shared/application/dto/local-time';
import { readCsv } from './csv';
import { Seeder } from './seeder';

/** agenda.csv -> citas. Todas las citas del paquete son del centro CEN-01 (LEEME.txt). */
export const agendaSeeder: Seeder = {
  name: 'agenda',
  async run(tx) {
    const filas = readCsv('agenda.csv');
    for (const f of filas) {
      const datos = {
        box: f.box,
        inicio: parseLocalDateTime(f.fecha_hora),
        duracionMin: Number(f.duracion_min),
        estado: f.estado,
      };
      await tx.cita.upsert({
        where: { id: f.cita_id },
        create: {
          id: f.cita_id,
          centroId: 'CEN-01',
          profesionalId: f.profesional_id,
          especialidadCodigo: Number(f.especialidad_codigo),
          tipoConsultaCodigo: Number(f.tipo_consulta_codigo),
          pacienteId: f.paciente_id,
          tipoIdentificador: Number(f.tipo_identificador),
          ...datos,
        },
        update: datos,
      });
    }
    return filas.length;
  },
};
