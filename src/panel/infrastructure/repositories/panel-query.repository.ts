import { Injectable } from '@nestjs/common';
import { toSqlTimestamp } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
import {
  ETIQUETA_MOTIVO, MotivoPerdida, OfertaHistorial, proporcion, ResumenPanel,
} from '../../domain/entities/resumen-panel.entity';
import { FiltroPanel, PanelQueryPort } from '../../domain/ports/panel-query.port';

const horas = (minutos: unknown): number => Math.round((Number(minutos ?? 0) / 60) * 10) / 10;

@Injectable()
export class PanelQueryRepository extends PanelQueryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async resumen(f: FiltroPanel, ahora: Date): Promise<ResumenPanel> {
    const params = [f.centroId, f.desde, f.hasta];
    const conAhora = [...params, toSqlTimestamp(ahora)]; // solo la consulta de cupos usa $4
    // rango semiabierto [desde, hasta+1d) sobre la hora de inicio: usa los índices por centro e inicio
    const enPeriodo = (col: string) => `${col} >= $2::date AND ${col} < ($3::date + 1)`;

    const cupos = (await this.db.queryOne(
      `SELECT count(*) AS liberados,
              count(*) FILTER (WHERE cu.estado = 'recuperado') AS recuperados,
              count(*) FILTER (WHERE cu.estado = 'abierto' AND cu.inicio >  $4) AS en_gestion,
              count(*) FILTER (WHERE cu.estado = 'abierto' AND cu.inicio <= $4) AS perdidos,
              count(*) FILTER (WHERE cu.estado = 'abierto' AND cu.inicio <= $4
                                 AND NOT EXISTS (SELECT 1 FROM ofertas o WHERE o.cupo_id = cu.id)) AS perdidos_sin_ofertas
         FROM cupos cu
        WHERE cu.centro_id = $1 AND ${enPeriodo('cu.inicio')}`,
      conAhora,
    ))!;

    const ofertas = (await this.db.queryOne(
      `SELECT count(*) AS total,
              count(*) FILTER (WHERE o.respuesta = 'acepta') AS aceptadas,
              count(*) FILTER (WHERE o.respuesta = 'rechaza') AS rechazadas,
              count(*) FILTER (WHERE o.respuesta = 'no_contesta') AS no_contestadas,
              count(*) FILTER (WHERE o.respuesta = 'pendiente') AS pendientes
         FROM ofertas o JOIN cupos cu ON cu.id = o.cupo_id
        WHERE cu.centro_id = $1 AND ${enPeriodo('cu.inicio')}`,
      params,
    ))!;

    const h = (await this.db.queryOne(
      `SELECT coalesce(sum(duracion_min) FILTER (WHERE origen = 'agenda'), 0) AS agendados,
              coalesce(sum(duracion_min) FILTER (WHERE origen = 'agenda' AND estado IN ('cancelada','no_asistio')), 0) AS perdidos,
              coalesce(sum(duracion_min) FILTER (WHERE origen = 'cupo_recuperado' AND estado <> 'cancelada'), 0) AS recuperados
         FROM citas c
        WHERE c.centro_id = $1 AND ${enPeriodo('c.inicio')}`,
      params,
    ))!;

    const motivos = await this.db.query(
      `SELECT CASE
                WHEN c.estado = 'no_asistio'  THEN 'no_asistio'
                WHEN cu.estado = 'recuperado' THEN 'cupo_recuperado'
                WHEN cu.id IS NOT NULL        THEN 'cupo_liberado_no_recuperado'
                WHEN t.en IS NULL             THEN 'cancelada_sin_dato_de_aviso'
                ELSE 'cancelacion_tardia'
              END AS motivo,
              count(*) AS citas, sum(c.duracion_min) AS minutos
         FROM citas c
         LEFT JOIN cupos cu ON cu.cita_id = c.id
         LEFT JOIN LATERAL (SELECT en FROM cita_transiciones t
                             WHERE t.cita_id = c.id AND t.hacia = 'cancelada'
                             ORDER BY en DESC LIMIT 1) t ON true
        WHERE c.centro_id = $1 AND c.origen = 'agenda' AND c.estado IN ('cancelada','no_asistio')
          AND ${enPeriodo('c.inicio')}
        GROUP BY 1
        ORDER BY minutos DESC`,
      params,
    );

    const agendados = Number(h.agendados);
    const perdidos = Number(h.perdidos);
    const recuperados = Number(h.recuperados);
    return {
      cupos: {
        liberados: Number(cupos.liberados),
        recuperados: Number(cupos.recuperados),
        enGestion: Number(cupos.en_gestion),
        perdidos: Number(cupos.perdidos),
        perdidosSinOfertas: Number(cupos.perdidos_sin_ofertas),
        tasaRecuperacion: proporcion(Number(cupos.recuperados), Number(cupos.liberados)),
      },
      ofertas: {
        total: Number(ofertas.total),
        aceptadas: Number(ofertas.aceptadas),
        rechazadas: Number(ofertas.rechazadas),
        noContestadas: Number(ofertas.no_contestadas),
        pendientes: Number(ofertas.pendientes),
        tasaAceptacion: proporcion(Number(ofertas.aceptadas), Number(ofertas.total) - Number(ofertas.pendientes)),
      },
      horas: {
        agendadas: horas(agendados),
        perdidas: horas(perdidos),
        recuperadas: horas(recuperados),
        perdidasNetas: horas(Math.max(perdidos - recuperados, 0)),
        porcentajePerdidas: proporcion(perdidos, agendados),
        porcentajePerdidasNetas: proporcion(Math.max(perdidos - recuperados, 0), agendados),
      },
      perdidasPorMotivo: motivos.map((m) => ({
        motivo: m.motivo as MotivoPerdida,
        etiqueta: ETIQUETA_MOTIVO[m.motivo as MotivoPerdida],
        citas: Number(m.citas),
        horas: horas(m.minutos),
      })),
    };
  }

  async historialOfertas(
    f: FiltroPanel & { respuesta?: string },
    limite: number,
    desplazamiento: number,
  ): Promise<{ items: OfertaHistorial[]; total: number }> {
    const params: unknown[] = [f.centroId, f.desde, f.hasta];
    let porRespuesta = '';
    if (f.respuesta) {
      params.push(f.respuesta);
      porRespuesta = `AND o.respuesta = $4`;
    }
    const donde = `cu.centro_id = $1 AND cu.inicio >= $2::date AND cu.inicio < ($3::date + 1) ${porRespuesta}`;

    const rows = await this.db.query(
      `SELECT o.id, o.cupo_id, o.orden, o.paciente_id, o.respuesta, o.motivo, o.ofrecida_en,
              o.ofrecida_por, u1.nombre AS ofrecida_por_nombre,
              o.respondida_en, o.respondida_por, u2.nombre AS respondida_por_nombre,
              cu.inicio AS cupo_inicio, cu.box, p.nombre AS profesional, e.nombre AS especialidad
         FROM ofertas o
         JOIN cupos cu ON cu.id = o.cupo_id
         JOIN profesionales p ON p.id = cu.profesional_id
         JOIN especialidades e ON e.codigo = cu.especialidad_codigo
         JOIN usuarios u1 ON u1.id = o.ofrecida_por
         LEFT JOIN usuarios u2 ON u2.id = o.respondida_por
        WHERE ${donde}
        ORDER BY o.ofrecida_en DESC, o.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limite, desplazamiento],
    );
    const total = await this.db.queryOne(
      `SELECT count(*) AS n FROM ofertas o JOIN cupos cu ON cu.id = o.cupo_id WHERE ${donde}`,
      params,
    );

    return {
      total: Number(total!.n),
      items: rows.map((r) => ({
        id: r.id,
        cupoId: r.cupo_id,
        orden: r.orden,
        pacienteId: r.paciente_id,
        respuesta: r.respuesta,
        motivo: r.motivo,
        ofrecidaEn: r.ofrecida_en,
        ofrecidaPor: { id: r.ofrecida_por, nombre: r.ofrecida_por_nombre },
        respondidaEn: r.respondida_en,
        respondidaPor: r.respondida_por ? { id: r.respondida_por, nombre: r.respondida_por_nombre } : null,
        cupo: { inicio: r.cupo_inicio, box: r.box, profesional: r.profesional, especialidad: r.especialidad },
      })),
    };
  }
}
