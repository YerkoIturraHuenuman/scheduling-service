import { Injectable } from '@nestjs/common';
import { toSqlTimestamp } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { EntradaListaEspera } from '../../domain/entities/entrada-lista-espera';
import { CriterioCandidatos, ListaEsperaRepositoryPort } from '../../domain/ports/lista-espera-repository.port';

const COLUMNAS = `le.id, le.paciente_id, le.tipo_identificador, le.especialidad_codigo, le.centro_id,
                  le.prioridad, le.fecha_ingreso::text AS fecha_ingreso`;

/** Mismo criterio de orden que `compararPorPrioridadClinica`, apoyado en lista_espera_orden_idx. */
const ORDEN = `ORDER BY le.prioridad_rank, le.fecha_ingreso, le.paciente_id`;

const mapear = (r: Record<string, any>): EntradaListaEspera => ({
  id: r.id,
  pacienteId: r.paciente_id,
  tipoIdentificador: r.tipo_identificador,
  especialidadCodigo: r.especialidad_codigo,
  centroId: r.centro_id,
  prioridad: r.prioridad,
  fechaIngreso: r.fecha_ingreso,
});

@Injectable()
export class ListaEsperaRepository extends ListaEsperaRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  /** Condiciones de R4 compartidas por candidatos y conteo. $1 centro, $2 especialidad, $3 inicio, $4 fin, $5 excluidos. */
  private static readonly ELEGIBLE = `
    le.centro_id = $1 AND le.especialidad_codigo = $2 AND le.estado = 'activa'
    AND NOT (le.paciente_id = ANY($5::text[]))
    AND NOT EXISTS (
      SELECT 1 FROM citas c
       WHERE c.paciente_id = le.paciente_id AND c.estado <> 'cancelada'
         AND c.inicio < $4 AND c.fin > $3)`;

  private params(c: CriterioCandidatos): unknown[] {
    return [c.centroId, c.especialidadCodigo, toSqlTimestamp(c.inicio), toSqlTimestamp(c.fin), c.excluirPacienteIds];
  }

  async buscarCandidatos(criterio: CriterioCandidatos, limite: number): Promise<EntradaListaEspera[]> {
    const rows = await this.db.query(
      `SELECT ${COLUMNAS} FROM lista_espera le
        WHERE ${ListaEsperaRepository.ELEGIBLE}
        ${ORDEN} LIMIT $6`,
      [...this.params(criterio), limite],
    );
    return rows.map(mapear);
  }

  async contarElegibles(criterio: CriterioCandidatos): Promise<number> {
    const r = await this.db.queryOne(
      `SELECT count(*) AS n FROM lista_espera le WHERE ${ListaEsperaRepository.ELEGIBLE}`,
      this.params(criterio),
    );
    return Number(r?.n ?? 0);
  }

  async buscarOmitidosPorConflicto(criterio: CriterioCandidatos, limite: number) {
    const rows = await this.db.query(
      `SELECT ${COLUMNAS}, c.id AS cita_id, c.inicio AS cita_inicio
         FROM lista_espera le
         JOIN LATERAL (
           SELECT id, inicio FROM citas c
            WHERE c.paciente_id = le.paciente_id AND c.estado <> 'cancelada'
              AND c.inicio < $4 AND c.fin > $3
            ORDER BY c.inicio LIMIT 1) c ON true
        WHERE le.centro_id = $1 AND le.especialidad_codigo = $2 AND le.estado = 'activa'
          AND NOT (le.paciente_id = ANY($5::text[]))
        ${ORDEN} LIMIT $6`,
      [...this.params(criterio), limite],
    );
    return rows.map((r) => ({ ...mapear(r), citaId: r.cita_id as string, citaInicio: r.cita_inicio as Date }));
  }

  async listar(
    filtro: { centroId: string; especialidadCodigo?: number },
    limite: number,
    desplazamiento: number,
  ): Promise<{ items: EntradaListaEspera[]; total: number }> {
    const params: unknown[] = [filtro.centroId];
    let porEspecialidad = '';
    if (filtro.especialidadCodigo) {
      params.push(filtro.especialidadCodigo);
      porEspecialidad = `AND le.especialidad_codigo = $2`;
    }
    const where = `le.centro_id = $1 AND le.estado = 'activa' ${porEspecialidad}`;
    const [rows, total] = await Promise.all([
      this.db.query(
        `SELECT ${COLUMNAS} FROM lista_espera le WHERE ${where}
          ORDER BY le.especialidad_codigo, le.prioridad_rank, le.fecha_ingreso, le.paciente_id
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limite, desplazamiento],
      ),
      this.db.queryOne(`SELECT count(*) AS n FROM lista_espera le WHERE ${where}`, params),
    ]);
    return { items: rows.map(mapear), total: Number(total?.n ?? 0) };
  }

  async marcarAsignada(pacienteId: string, centroId: string, especialidadCodigo: number): Promise<void> {
    await this.db.query(
      `WITH u AS (UPDATE lista_espera SET estado = 'asignada'
                   WHERE paciente_id = $1 AND centro_id = $2 AND especialidad_codigo = $3 AND estado = 'activa'
               RETURNING id)
       SELECT id FROM u`,
      [pacienteId, centroId, especialidadCodigo],
    );
  }
}
