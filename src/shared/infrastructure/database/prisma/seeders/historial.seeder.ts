import { readCsv } from './csv';
import { Seeder } from './seeder';

/**
 * historial_asistencia.csv. El archivo trae una fila exacta repetida (PAC-206, 2026-11-02, asistio):
 * la restricción UNIQUE y skipDuplicates (ON CONFLICT DO NOTHING) la descartan.
 */
export const historialSeeder: Seeder = {
  name: 'historial-asistencia',
  async run(tx) {
    const filas = readCsv('historial_asistencia.csv');
    await tx.historialAsistencia.createMany({
      data: filas.map((f) => ({
        pacienteId: f.paciente_id,
        fecha: new Date(`${f.fecha}T00:00:00Z`),
        estadoFinal: f.estado_final,
      })),
      skipDuplicates: true,
    });
    return filas.length;
  },
};
