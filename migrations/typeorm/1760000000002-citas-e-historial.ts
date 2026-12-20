import { MigrationInterface, QueryRunner } from 'typeorm';

/** HU-1: citas (con R6 garantizada por la base) e historial de asistencia (R7). */
export class CitasEHistorial1760000000002 implements MigrationInterface {
  name = 'CitasEHistorial1760000000002';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE SEQUENCE citas_seq START 1000`);
    await q.query(`
      CREATE TABLE citas (
        id                  text PRIMARY KEY DEFAULT ('CIT-' || lpad(nextval('citas_seq')::text, 4, '0')),
        centro_id           text NOT NULL REFERENCES centros(id),
        profesional_id      text NOT NULL REFERENCES profesionales(id),
        box                 text NOT NULL,
        especialidad_codigo smallint NOT NULL REFERENCES especialidades(codigo),
        tipo_consulta_codigo smallint NOT NULL REFERENCES consultas_clinicas(codigo),
        paciente_id         text NOT NULL,
        tipo_identificador  smallint NOT NULL REFERENCES tipos_identificador(codigo),
        inicio              timestamp NOT NULL,
        duracion_min        smallint NOT NULL CHECK (duracion_min > 0),
        fin                 timestamp GENERATED ALWAYS AS (inicio + duracion_min * interval '1 minute') STORED,
        estado              text NOT NULL
          CHECK (estado IN ('agendada','confirmada','llego','atendida','cancelada','no_asistio')),
        origen              text NOT NULL DEFAULT 'agenda' CHECK (origen IN ('agenda','cupo_recuperado')),
        creada_en           timestamp NOT NULL DEFAULT (now() AT TIME ZONE 'America/Santiago'),
        actualizada_en      timestamp NOT NULL DEFAULT (now() AT TIME ZONE 'America/Santiago')
      )`);

    // R6: dos citas no pueden ocupar el mismo box a la misma hora (las canceladas liberan el box).
    await q.query(`
      ALTER TABLE citas ADD CONSTRAINT citas_box_sin_solape
        EXCLUDE USING gist (centro_id WITH =, box WITH =, tsrange(inicio, fin) WITH &&)
        WHERE (estado <> 'cancelada')`);

    await q.query(`CREATE INDEX citas_centro_inicio_idx ON citas (centro_id, inicio)`);
    await q.query(`CREATE INDEX citas_paciente_inicio_idx ON citas (paciente_id, inicio)`);
    await q.query(
      `CREATE INDEX citas_no_asistio_idx ON citas (paciente_id, inicio) WHERE estado = 'no_asistio'`,
    );

    await q.query(`
      CREATE TABLE historial_asistencia (
        id           bigserial PRIMARY KEY,
        paciente_id  text NOT NULL,
        fecha        date NOT NULL,
        estado_final text NOT NULL CHECK (estado_final IN ('asistio','no_asistio','cancelada')),
        UNIQUE (paciente_id, fecha, estado_final)
      )`);
    // R7: consulta "inasistencias del paciente en los últimos 90 días"
    await q.query(
      `CREATE INDEX historial_no_asistio_idx ON historial_asistencia (paciente_id, fecha)
         WHERE estado_final = 'no_asistio'`,
    );
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS historial_asistencia`);
    await q.query(`DROP TABLE IF EXISTS citas`);
    await q.query(`DROP SEQUENCE IF EXISTS citas_seq`);
  }
}
