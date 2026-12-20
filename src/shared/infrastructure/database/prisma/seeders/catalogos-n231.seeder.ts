import { readCsv } from './csv';
import { Seeder } from './seeder';

/** Listas oficiales N°231 (UTF-8 con BOM, separador `;`, columnas Código;Valor). */
export const catalogosN231Seeder: Seeder = {
  name: 'catalogos-n231',
  async run(tx) {
    const leer = (archivo: string) =>
      readCsv(archivo, ';').map((f) => ({ codigo: Number(f['Código']), nombre: f['Valor'] }));
    const listas = [
      { delegate: tx.especialidad, filas: leer('codigos_n231/especialidad-subespecialidad_medica_v1.0.0.csv') },
      { delegate: tx.consultaClinica, filas: leer('codigos_n231/consulta_clinica_v1.0.0.csv') },
      { delegate: tx.tipoIdentificador, filas: leer('codigos_n231/tipo_identificador_v1.0.0.csv') },
      { delegate: tx.region, filas: leer('codigos_n231/region_v1.0.0.csv') },
      { delegate: tx.comuna, filas: leer('codigos_n231/comuna_v1.0.0.csv') },
    ];
    let total = 0;
    for (const { delegate, filas } of listas) {
      for (const fila of filas) {
        await (delegate as any).upsert({ where: { codigo: fila.codigo }, create: fila, update: { nombre: fila.nombre } });
      }
      total += filas.length;
    }
    return total;
  },
};
