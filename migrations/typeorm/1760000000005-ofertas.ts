import { MigrationInterface, QueryRunner } from 'typeorm';

/** HU-4: ofertas de cupo. R5: cada oferta (a quién, cuándo y qué respondió) queda registrada y no se puede borrar. */
export class Ofertas1760000000005 implements MigrationInterface {
  name = 'Ofertas1760000000005';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE ofertas (
        id              bigserial PRIMARY KEY,
        cupo_id         bigint NOT NULL REFERENCES cupos(id),
        paciente_id     text NOT NULL,
        lista_espera_id bigint NOT NULL REFERENCES lista_espera(id),
        orden           smallint NOT NULL CHECK (orden >= 1),
        motivo          text NOT NULL,
        respuesta       text NOT NULL DEFAULT 'pendiente'
                        CHECK (respuesta IN ('pendiente','acepta','rechaza','no_contesta')),
        ofrecida_en     timestamp NOT NULL,
        ofrecida_por    text NOT NULL REFERENCES usuarios(id),
        respondida_en   timestamp,
        respondida_por  text REFERENCES usuarios(id),
        UNIQUE (cupo_id, paciente_id),
        UNIQUE (cupo_id, orden),
        CHECK ((respuesta = 'pendiente') = (respondida_en IS NULL))
      )`);

    // A lo más una oferta pendiente por cupo: nadie ofrece el mismo cupo a dos personas a la vez.
    await q.query(`CREATE UNIQUE INDEX ofertas_una_pendiente_por_cupo ON ofertas (cupo_id) WHERE respuesta = 'pendiente'`);
    await q.query(`CREATE INDEX ofertas_ofrecida_en_idx ON ofertas (ofrecida_en)`);

    // R5 garantizada en la base: no se borra y solo cambia una vez de "pendiente" a su respuesta final.
    await q.query(`
      CREATE FUNCTION ofertas_proteger_historial() RETURNS trigger AS $$
      BEGIN
        IF TG_OP IN ('DELETE', 'TRUNCATE') THEN
          RAISE EXCEPTION 'Las ofertas no se pueden borrar (R5)' USING ERRCODE = 'integrity_constraint_violation';
        END IF;
        IF OLD.respuesta <> 'pendiente' THEN
          RAISE EXCEPTION 'La oferta % ya tiene respuesta y no se puede modificar', OLD.id
            USING ERRCODE = 'integrity_constraint_violation';
        END IF;
        IF NEW.cupo_id <> OLD.cupo_id OR NEW.paciente_id <> OLD.paciente_id OR NEW.lista_espera_id <> OLD.lista_espera_id
           OR NEW.orden <> OLD.orden OR NEW.motivo <> OLD.motivo OR NEW.ofrecida_en <> OLD.ofrecida_en
           OR NEW.ofrecida_por <> OLD.ofrecida_por THEN
          RAISE EXCEPTION 'Solo se puede registrar la respuesta de la oferta %', OLD.id
            USING ERRCODE = 'integrity_constraint_violation';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql`);
    await q.query(`
      CREATE TRIGGER ofertas_proteger_historial BEFORE UPDATE OR DELETE ON ofertas
        FOR EACH ROW EXECUTE FUNCTION ofertas_proteger_historial()`);
    await q.query(`
      CREATE TRIGGER ofertas_sin_truncate BEFORE TRUNCATE ON ofertas
        FOR EACH STATEMENT EXECUTE FUNCTION ofertas_proteger_historial()`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS ofertas`);
    await q.query(`DROP FUNCTION IF EXISTS ofertas_proteger_historial()`);
  }
}
