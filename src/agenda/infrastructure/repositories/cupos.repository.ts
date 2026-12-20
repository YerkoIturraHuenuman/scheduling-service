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
    return {
      id: r!.id,
      citaId: r!.cita_id,
      centroId: r!.centro_id,
      profesionalId: r!.profesional_id,
      box: r!.box,
      especialidadCodigo: r!.especialidad_codigo,
      inicio: r!.inicio,
      fin: r!.fin,
      estado: r!.estado,
      liberadoEn: r!.liberado_en,
      liberadoPor: r!.liberado_por,
    };
  }
}
