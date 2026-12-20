-- HU-0: catálogos N°231, centros, usuarios y profesionales.

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE especialidades (codigo smallint PRIMARY KEY, nombre text NOT NULL);

CREATE TABLE consultas_clinicas (codigo smallint PRIMARY KEY, nombre text NOT NULL);

CREATE TABLE tipos_identificador (codigo smallint PRIMARY KEY, nombre text NOT NULL);

CREATE TABLE regiones (codigo smallint PRIMARY KEY, nombre text NOT NULL);

CREATE TABLE comunas (codigo integer PRIMARY KEY, nombre text NOT NULL);

CREATE TABLE centros (
        id            text PRIMARY KEY,
        nombre        text NOT NULL,
        codigo_deis   text NOT NULL UNIQUE,
        region_codigo smallint NOT NULL REFERENCES regiones(codigo),
        comuna_codigo integer  NOT NULL REFERENCES comunas(codigo)
      );

CREATE TABLE usuarios (
        id        text PRIMARY KEY,
        nombre    text NOT NULL,
        rol       text NOT NULL CHECK (rol IN ('secretaria', 'jefa')),
        centro_id text NOT NULL REFERENCES centros(id),
        activo    boolean NOT NULL DEFAULT true
      );

CREATE TABLE profesionales (
        id                 text PRIMARY KEY,
        nombre             text NOT NULL,
        centro_id          text NOT NULL REFERENCES centros(id),
        especialidad_codigo smallint NOT NULL REFERENCES especialidades(codigo),
        box_habitual       text NOT NULL
      );
