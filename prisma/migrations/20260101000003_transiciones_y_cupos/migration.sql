-- HU-2: bitácora de cambios de estado y cupos liberados (R2).

CREATE TABLE cita_transiciones (
        id         bigserial PRIMARY KEY,
        cita_id    text NOT NULL REFERENCES citas(id),
        desde      text NOT NULL,
        hacia      text NOT NULL,
        usuario_id text NOT NULL REFERENCES usuarios(id),
        en         timestamp NOT NULL
      );

CREATE INDEX cita_transiciones_cita_idx ON cita_transiciones (cita_id, en);

CREATE TABLE cupos (
        id                  bigserial PRIMARY KEY,
        cita_id             text NOT NULL UNIQUE REFERENCES citas(id),
        centro_id           text NOT NULL REFERENCES centros(id),
        profesional_id      text NOT NULL REFERENCES profesionales(id),
        box                 text NOT NULL,
        especialidad_codigo smallint NOT NULL REFERENCES especialidades(codigo),
        inicio              timestamp NOT NULL,
        fin                 timestamp NOT NULL,
        estado              text NOT NULL DEFAULT 'abierto' CHECK (estado IN ('abierto','recuperado')),
        liberado_en         timestamp NOT NULL,
        liberado_por        text NOT NULL REFERENCES usuarios(id),
        recuperado_en       timestamp,
        cita_recuperada_id  text REFERENCES citas(id)
      );

CREATE INDEX cupos_centro_estado_inicio_idx ON cupos (centro_id, estado, inicio);
