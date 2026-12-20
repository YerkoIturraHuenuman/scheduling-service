import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
import { CitaDelDia } from '../../domain/entities/cita-del-dia.entity';
import { AgendaQueryPort } from '../../domain/ports/agenda-query.port';

@Injectable()
export class AgendaQueryRepository extends AgendaQueryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async citasDelDia(centroId: string, fecha: string, profesionalId?: string): Promise<CitaDelDia[]> {
    const params: unknown[] = [centroId, fecha];
    let filtroProfesional = '';
    if (profesionalId) {
      params.push(profesionalId);
      filtroProfesional = `AND c.profesional_id = $3`;
    }
    // rango semiabierto [fecha, fecha+1d): usa el índice (centro_id, inicio)
    const rows = await this.db.query(
      `SELECT c.id, c.profesional_id, p.nombre AS profesional_nombre, c.box,
              c.especialidad_codigo, e.nombre AS especialidad_nombre,
              c.tipo_consulta_codigo, tc.nombre AS tipo_consulta_nombre,
              c.paciente_id, c.tipo_identificador, c.inicio, c.fin, c.duracion_min, c.estado, c.origen
         FROM citas c
         JOIN profesionales p ON p.id = c.profesional_id
         JOIN especialidades e ON e.codigo = c.especialidad_codigo
         JOIN consultas_clinicas tc ON tc.codigo = c.tipo_consulta_codigo
        WHERE c.centro_id = $1
          AND c.inicio >= $2::date AND c.inicio < ($2::date + 1)
          ${filtroProfesional}
        ORDER BY c.box, c.inicio, c.id`,
      params,
    );
    return rows.map((r) => ({
      id: r.id,
      profesionalId: r.profesional_id,
      profesionalNombre: r.profesional_nombre,
      box: r.box,
      especialidadCodigo: r.especialidad_codigo,
      especialidadNombre: r.especialidad_nombre,
      tipoConsultaCodigo: r.tipo_consulta_codigo,
      tipoConsultaNombre: r.tipo_consulta_nombre,
      pacienteId: r.paciente_id,
      tipoIdentificador: r.tipo_identificador,
      inicio: r.inicio,
      fin: r.fin,
      duracionMin: r.duracion_min,
      estado: r.estado,
      origen: r.origen,
    }));
  }
}
