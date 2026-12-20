import { MigrationInterface, QueryRunner } from 'typeorm';

/** HU-0: catálogos N°231, centros, usuarios y profesionales. */
export class BaseCatalogos1760000000001 implements MigrationInterface {
  name = 'BaseCatalogos1760000000001';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE EXTENSION IF NOT EXISTS btree_gist`);

    // Listas oficiales de la Norma Técnica N°231, copiadas sin cambios (código, valor)
    await q.query(`CREATE TABLE especialidades (codigo smallint PRIMARY KEY, nombre text NOT NULL)`);
    await q.query(`CREATE TABLE consultas_clinicas (codigo smallint PRIMARY KEY, nombre text NOT NULL)`);
    await q.query(`CREATE TABLE tipos_identificador (codigo smallint PRIMARY KEY, nombre text NOT NULL)`);
    await q.query(`CREATE TABLE regiones (codigo smallint PRIMARY KEY, nombre text NOT NULL)`);
    await q.query(`CREATE TABLE comunas (codigo integer PRIMARY KEY, nombre text NOT NULL)`);

    await q.query(`
      CREATE TABLE centros (
        id            text PRIMARY KEY,
        nombre        text NOT NULL,
        codigo_deis   text NOT NULL UNIQUE,
        region_codigo smallint NOT NULL REFERENCES regiones(codigo),
        comuna_codigo integer  NOT NULL REFERENCES comunas(codigo)
      )`);

    await q.query(`
      CREATE TABLE usuarios (
        id        text PRIMARY KEY,
        nombre    text NOT NULL,
        rol       text NOT NULL CHECK (rol IN ('secretaria', 'jefa')),
        centro_id text NOT NULL REFERENCES centros(id),
        activo    boolean NOT NULL DEFAULT true
      )`);

    await q.query(`
      CREATE TABLE profesionales (
        id                 text PRIMARY KEY,
        nombre             text NOT NULL,
        centro_id          text NOT NULL REFERENCES centros(id),
        especialidad_codigo smallint NOT NULL REFERENCES especialidades(codigo),
        box_habitual       text NOT NULL
      )`);
  }

  async down(q: QueryRunner): Promise<void> {
    for (const t of [
      'profesionales', 'usuarios', 'centros', 'comunas', 'regiones',
      'tipos_identificador', 'consultas_clinicas', 'especialidades',
    ]) {
      await q.query(`DROP TABLE IF EXISTS ${t}`);
    }
  }
}
