import { readCsv } from './csv';
import { Seeder } from './seeder';

export const listaEsperaSeeder: Seeder = {
  name: 'lista-espera',
  async run(tx) {
    const filas = readCsv('lista_espera.csv');
    for (const f of filas) {
      const datos = { prioridad: f.prioridad, fechaIngreso: new Date(`${f.fecha_ingreso}T00:00:00Z`) };
      await tx.listaEspera.upsert({
        where: {
          pacienteId_especialidadCodigo_centroId: {
            pacienteId: f.paciente_id,
            especialidadCodigo: Number(f.especialidad_codigo),
            centroId: f.centro_id,
          },
        },
        create: {
          pacienteId: f.paciente_id,
          tipoIdentificador: Number(f.tipo_identificador),
          especialidadCodigo: Number(f.especialidad_codigo),
          centroId: f.centro_id,
          ...datos,
        },
        update: datos,
      });
    }
    return filas.length;
  },
};
