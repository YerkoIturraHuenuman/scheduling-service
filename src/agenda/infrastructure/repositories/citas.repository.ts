import { Injectable } from '@nestjs/common';
import { toSqlTimestamp } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
import { Cita, EstadoCita } from '../../domain/entities/cita.entity';
import { TransicionInvalidaError } from '../../domain/errors/transicion-invalida.error';
import { CitasRepositoryPort } from '../../domain/ports/citas-repository.port';

@Injectable()
export class CitasRepository extends CitasRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async obtenerParaActualizar(citaId: string): Promise<Cita | null> {
    const r = await this.db.queryOne(
      `SELECT id, centro_id, profesional_id, box, especialidad_codigo, paciente_id, inicio, duracion_min, estado
         FROM citas WHERE id = $1 FOR UPDATE`,
      [citaId],
    );
    return r
      ? new Cita(r.id, r.centro_id, r.profesional_id, r.box, r.especialidad_codigo, r.paciente_id, r.inicio, r.duracion_min, r.estado)
      : null;
  }

  async guardarTransicion(cita: Cita, desde: EstadoCita, usuarioId: string, en: Date): Promise<void> {
    const ts = toSqlTimestamp(en);
    // CTE: TypeORM devuelve [filas, n] para UPDATE directo; con CTE + SELECT devuelve las filas.
    const actualizadas = await this.db.query(
      `WITH u AS (
         UPDATE citas SET estado = $2, actualizada_en = $4
          WHERE id = $1 AND estado = $3
      RETURNING id)
       SELECT id FROM u`,
      [cita.id, cita.estado, desde, ts],
    );
    if (actualizadas.length === 0) {
      // otro proceso cambió el estado entre la lectura y la escritura
      throw new TransicionInvalidaError(cita.id, desde, cita.estado, []);
    }
    await this.db.query(
      `INSERT INTO cita_transiciones (cita_id, desde, hacia, usuario_id, en) VALUES ($1, $2, $3, $4, $5)`,
      [cita.id, desde, cita.estado, usuarioId, ts],
    );
  }

  async buscarCitaQueSeCruza(pacienteId: string, inicio: Date, fin: Date): Promise<string | null> {
    const r = await this.db.queryOne(
      `SELECT id FROM citas
        WHERE paciente_id = $1 AND estado <> 'cancelada' AND inicio < $3 AND fin > $2
        ORDER BY inicio LIMIT 1`,
      [pacienteId, toSqlTimestamp(inicio), toSqlTimestamp(fin)],
    );
    return r ? (r.id as string) : null;
  }

  async crearDesdeCupo(d: Parameters<CitasRepositoryPort['crearDesdeCupo']>[0]): Promise<string> {
    // R6: la restricción EXCLUDE de la tabla impide que el box esté ocupado a esa hora
    const r = await this.db.queryOne(
      `INSERT INTO citas (centro_id, profesional_id, box, especialidad_codigo, tipo_consulta_codigo,
                          paciente_id, tipo_identificador, inicio, duracion_min, estado, origen)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'agendada', 'cupo_recuperado')
       RETURNING id`,
      [d.centroId, d.profesionalId, d.box, d.especialidadCodigo, d.tipoConsultaCodigo, d.pacienteId,
       d.tipoIdentificador, toSqlTimestamp(d.inicio), d.duracionMin],
    );
    return r!.id as string;
  }
}
