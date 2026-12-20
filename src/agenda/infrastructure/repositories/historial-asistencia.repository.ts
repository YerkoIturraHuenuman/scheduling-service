import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
import { HistorialAsistenciaPort } from '../../domain/ports/historial-asistencia.port';

@Injectable()
export class HistorialAsistenciaRepository extends HistorialAsistenciaPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async inasistenciasPorPaciente(
    pacienteIds: string[],
    desde: string,
    hasta: string,
  ): Promise<Map<string, number>> {
    const resultado = new Map<string, number>();
    if (pacienteIds.length === 0) return resultado;
    // UNION (sin ALL) deduplica el mismo día si aparece en el historial y en la agenda
    const rows = await this.db.query(
      `SELECT paciente_id, count(*) AS n
         FROM (
           SELECT paciente_id, fecha
             FROM historial_asistencia
            WHERE estado_final = 'no_asistio' AND paciente_id = ANY($1)
              AND fecha BETWEEN $2::date AND $3::date
           UNION
           SELECT paciente_id, inicio::date
             FROM citas
            WHERE estado = 'no_asistio' AND paciente_id = ANY($1)
              AND inicio >= $2::date AND inicio < ($3::date + 1)
         ) dias
        GROUP BY paciente_id`,
      [pacienteIds, desde, hasta],
    );
    for (const r of rows) resultado.set(r.paciente_id, Number(r.n));
    return resultado;
  }
}
