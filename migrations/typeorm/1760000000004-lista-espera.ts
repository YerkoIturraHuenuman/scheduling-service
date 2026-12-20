import { MigrationInterface, QueryRunner } from 'typeorm';

/** HU-3: lista de espera con el orden de R3 resuelto por índice (no en memoria). */
export class ListaEspera1760000000004 implements MigrationInterface {
  name = 'ListaEspera1760000000004';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE lista_espera (
        id                  bigserial PRIMARY KEY,
        paciente_id         text NOT NULL,
        tipo_identificador  smallint NOT NULL REFERENCES tipos_identificador(codigo),
        especialidad_codigo smallint NOT NULL REFERENCES especialidades(codigo),
        centro_id           text NOT NULL REFERENCES centros(id),
        prioridad           text NOT NULL CHECK (prioridad IN ('Alta','Media','Baja')),
        prioridad_rank      smallint GENERATED ALWAYS AS (
                              CASE prioridad WHEN 'Alta' THEN 1 WHEN 'Media' THEN 2 ELSE 3 END
                            ) STORED,
        fecha_ingreso       date NOT NULL,
        estado              text NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa','asignada')),
        UNIQUE (paciente_id, especialidad_codigo, centro_id)
      )`);

    // R3 + R4: el índice sigue el orden exacto de la consulta (centro, especialidad, prioridad, antigüedad).
    // Con 5.000 o 500.000 personas el candidato se obtiene recorriendo el índice hasta cumplir el LIMIT.
    await q.query(`
      CREATE INDEX lista_espera_orden_idx
        ON lista_espera (centro_id, especialidad_codigo, prioridad_rank, fecha_ingreso, paciente_id)
        WHERE estado = 'activa'`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS lista_espera`);
  }
}
