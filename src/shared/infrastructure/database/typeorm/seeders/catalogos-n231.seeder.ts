import { EntityManager } from 'typeorm';
import { readCsv } from './csv';
import { Seeder } from './seeder';

const LISTAS: Array<{ tabla: string; archivo: string }> = [
  { tabla: 'especialidades', archivo: 'codigos_n231/especialidad-subespecialidad_medica_v1.0.0.csv' },
  { tabla: 'consultas_clinicas', archivo: 'codigos_n231/consulta_clinica_v1.0.0.csv' },
  { tabla: 'tipos_identificador', archivo: 'codigos_n231/tipo_identificador_v1.0.0.csv' },
  { tabla: 'regiones', archivo: 'codigos_n231/region_v1.0.0.csv' },
  { tabla: 'comunas', archivo: 'codigos_n231/comuna_v1.0.0.csv' },
];

/** Listas oficiales N°231 (UTF-8 con BOM, separador `;`, columnas Código;Valor). */
export const catalogosN231Seeder: Seeder = {
  name: 'catalogos-n231',
  async run(manager: EntityManager): Promise<number> {
    let total = 0;
    for (const { tabla, archivo } of LISTAS) {
      const filas = readCsv(archivo, ';');
      const codigos = filas.map((f) => Number(f['Código']));
      const valores = filas.map((f) => f['Valor']);
      await manager.query(
        `INSERT INTO ${tabla} (codigo, nombre)
         SELECT * FROM unnest($1::int[], $2::text[])
         ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre`,
        [codigos, valores],
      );
      total += filas.length;
    }
    return total;
  },
};
