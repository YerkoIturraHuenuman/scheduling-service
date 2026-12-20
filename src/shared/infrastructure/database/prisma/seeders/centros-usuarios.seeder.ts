import { readCsv, readJson } from './csv';
import { Seeder } from './seeder';

export const centrosUsuariosSeeder: Seeder = {
  name: 'centros-usuarios',
  async run(tx) {
    const centros = readCsv('centros.csv');
    for (const c of centros) {
      const datos = {
        nombre: c.nombre,
        codigoDeis: c.codigo_deis,
        regionCodigo: Number(c.region_codigo),
        comunaCodigo: Number(c.comuna_codigo),
      };
      await tx.centro.upsert({ where: { id: c.centro_id }, create: { id: c.centro_id, ...datos }, update: datos });
    }

    const usuarios = readJson<Array<{ id: string; nombre: string; rol: string; centro_id: string }>>(
      'extras/usuarios.json',
    );
    for (const u of usuarios) {
      const datos = { nombre: u.nombre, rol: u.rol, centroId: u.centro_id };
      await tx.usuario.upsert({ where: { id: u.id }, create: { id: u.id, ...datos }, update: datos });
    }
    return centros.length + usuarios.length;
  },
};
