-- HU-3: lista de espera con el orden de R3 resuelto por índice (no en memoria).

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
      );

CREATE INDEX lista_espera_orden_idx
        ON lista_espera (centro_id, especialidad_codigo, prioridad_rank, fecha_ingreso, paciente_id)
        WHERE estado = 'activa';
