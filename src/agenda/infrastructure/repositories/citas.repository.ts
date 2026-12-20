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
}
