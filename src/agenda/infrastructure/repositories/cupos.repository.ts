import { Injectable } from '@nestjs/common';
import { toSqlTimestamp } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
import { Cupo, NuevoCupo } from '../../domain/entities/cupo.entity';
import { CuposRepositoryPort } from '../../domain/ports/cupos-repository.port';

@Injectable()
export class CuposRepository extends CuposRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async obtenerParaActualizar(cupoId: number): Promise<Cupo | null> {
    const r = await this.db.queryOne(
      `SELECT id, cita_id, centro_id, profesional_id, box, especialidad_codigo, inicio, fin, estado, liberado_en, liberado_por
         FROM cupos WHERE id = $1 FOR UPDATE`,
      [cupoId],
    );
    return r ? this.mapear(r) : null;
  }

  async marcarRecuperado(cupoId: number, citaId: string, en: Date): Promise<void> {
    await this.db.query(
      `WITH u AS (UPDATE cupos SET estado = 'recuperado', cita_recuperada_id = $2, recuperado_en = $3
                   WHERE id = $1 RETURNING id)
       SELECT id FROM u`,
      [cupoId, citaId, toSqlTimestamp(en)],
    );
  }

  async crear(cupo: NuevoCupo, liberadoEn: Date, liberadoPor: string): Promise<Cupo> {
    const r = await this.db.queryOne(
      `INSERT INTO cupos (cita_id, centro_id, profesional_id, box, especialidad_codigo, inicio, fin, liberado_en, liberado_por)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, cita_id, centro_id, profesional_id, box, especialidad_codigo, inicio, fin, estado, liberado_en, liberado_por`,
      [
        cupo.citaId, cupo.centroId, cupo.profesionalId, cupo.box, cupo.especialidadCodigo,
        toSqlTimestamp(cupo.inicio), toSqlTimestamp(cupo.fin), toSqlTimestamp(liberadoEn), liberadoPor,
      ],
    );
    return this.mapear(r!);
  }

  private mapear(r: Record<string, any>): Cupo {
    return {
      id: r.id,
      citaId: r.cita_id,
      centroId: r.centro_id,
      profesionalId: r.profesional_id,
      box: r.box,
      especialidadCodigo: r.especialidad_codigo,
      inicio: r.inicio,
      fin: r.fin,
      estado: r.estado,
      liberadoEn: r.liberado_en,
      liberadoPor: r.liberado_por,
    };
  }
}
