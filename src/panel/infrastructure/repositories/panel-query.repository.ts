import { Injectable } from '@nestjs/common';
import { addDays } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import type { Prisma } from '@/shared/infrastructure/database/prisma/generated/client';
import {
  ETIQUETA_MOTIVO, MotivoPerdida, OfertaHistorial, proporcion, ResumenPanel,
} from '../../domain/entities/resumen-panel.entity';
import { FiltroPanel, PanelQueryPort } from '../../domain/ports/panel-query.port';

const horas = (minutos: number): number => Math.round((minutos / 60) * 10) / 10;

/** Rango semiabierto [desde, hasta+1d) sobre la hora de inicio: usa los índices por centro e inicio. */
const enPeriodo = (f: FiltroPanel): Prisma.DateTimeFilter => {
  const desde = new Date(`${f.desde}T00:00:00Z`);
  return { gte: desde, lt: addDays(new Date(`${f.hasta}T00:00:00Z`), 1) };
};

@Injectable()
export class PanelQueryRepository extends PanelQueryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async resumen(f: FiltroPanel, ahora: Date): Promise<ResumenPanel> {
    const c = this.db.client;
    const periodo = enPeriodo(f);
    const cuposDelPeriodo: Prisma.CupoWhereInput = { centroId: f.centroId, inicio: periodo };
    const abiertoVencido: Prisma.CupoWhereInput = { ...cuposDelPeriodo, estado: 'abierto', inicio: { ...periodo, lte: ahora } };

    const [liberados, recuperadosCupos, enGestion, perdidos, perdidosSinOfertas, ofertasPorRespuesta, minutosPorOrigen, perdidasPorCita] =
      await Promise.all([
        c.cupo.count({ where: cuposDelPeriodo }),
        c.cupo.count({ where: { ...cuposDelPeriodo, estado: 'recuperado' } }),
        c.cupo.count({ where: { ...cuposDelPeriodo, estado: 'abierto', inicio: { ...periodo, gt: ahora } } }),
        c.cupo.count({ where: abiertoVencido }),
        c.cupo.count({ where: { ...abiertoVencido, ofertas: { none: {} } } }),
        c.oferta.groupBy({ by: ['respuesta'], where: { cupo: cuposDelPeriodo }, _count: { _all: true } }),
        c.cita.groupBy({
          by: ['origen', 'estado'],
          where: { centroId: f.centroId, inicio: periodo },
          _sum: { duracionMin: true },
        }),
        // Citas perdidas con lo necesario para clasificar el motivo (cupo liberado y última cancelación)
        c.cita.findMany({
          where: { centroId: f.centroId, origen: 'agenda', estado: { in: ['cancelada', 'no_asistio'] }, inicio: periodo },
          select: {
            estado: true,
            duracionMin: true,
            cupo: { select: { estado: true } },
            transiciones: { where: { hacia: 'cancelada' }, select: { id: true }, take: 1 },
          },
        }),
      ]);

    const ofertasDe = (respuesta: string) => ofertasPorRespuesta.find((o) => o.respuesta === respuesta)?._count._all ?? 0;
    const ofertasTotal = ofertasPorRespuesta.reduce((n, o) => n + o._count._all, 0);
    const pendientes = ofertasDe('pendiente');
    const aceptadas = ofertasDe('acepta');

    const minutos = (origen: string, estados?: string[]) =>
      minutosPorOrigen
        .filter((m) => m.origen === origen && (!estados || estados.includes(m.estado)))
        .reduce((n, m) => n + (m._sum.duracionMin ?? 0), 0);
    const agendados = minutos('agenda');
    const perdidosMin = minutos('agenda', ['cancelada', 'no_asistio']);
    const recuperadosMin = minutosPorOrigen
      .filter((m) => m.origen === 'cupo_recuperado' && m.estado !== 'cancelada')
      .reduce((n, m) => n + (m._sum.duracionMin ?? 0), 0);

    const motivos = new Map<MotivoPerdida, { citas: number; minutos: number }>();
    for (const cita of perdidasPorCita) {
      const motivo: MotivoPerdida =
        cita.estado === 'no_asistio'
          ? 'no_asistio'
          : cita.cupo?.estado === 'recuperado'
            ? 'cupo_recuperado'
            : cita.cupo
              ? 'cupo_liberado_no_recuperado'
              : cita.transiciones.length === 0
                ? 'cancelada_sin_dato_de_aviso'
                : 'cancelacion_tardia';
      const acumulado = motivos.get(motivo) ?? { citas: 0, minutos: 0 };
      motivos.set(motivo, { citas: acumulado.citas + 1, minutos: acumulado.minutos + cita.duracionMin });
    }

    const netos = Math.max(perdidosMin - recuperadosMin, 0);
    return {
      cupos: {
        liberados,
        recuperados: recuperadosCupos,
        enGestion,
        perdidos,
        perdidosSinOfertas,
        tasaRecuperacion: proporcion(recuperadosCupos, liberados),
      },
      ofertas: {
        total: ofertasTotal,
        aceptadas,
        rechazadas: ofertasDe('rechaza'),
        noContestadas: ofertasDe('no_contesta'),
        pendientes,
        tasaAceptacion: proporcion(aceptadas, ofertasTotal - pendientes),
      },
      horas: {
        agendadas: horas(agendados),
        perdidas: horas(perdidosMin),
        recuperadas: horas(recuperadosMin),
        perdidasNetas: horas(netos),
        porcentajePerdidas: proporcion(perdidosMin, agendados),
        porcentajePerdidasNetas: proporcion(netos, agendados),
      },
      perdidasPorMotivo: [...motivos.entries()]
        .sort((a, b) => b[1].minutos - a[1].minutos)
        .map(([motivo, v]) => ({ motivo, etiqueta: ETIQUETA_MOTIVO[motivo], citas: v.citas, horas: horas(v.minutos) })),
    };
  }

  async historialOfertas(
    f: FiltroPanel & { respuesta?: string },
    limite: number,
    desplazamiento: number,
  ): Promise<{ items: OfertaHistorial[]; total: number }> {
    const where: Prisma.OfertaWhereInput = {
      cupo: { centroId: f.centroId, inicio: enPeriodo(f) },
      ...(f.respuesta && { respuesta: f.respuesta }),
    };
    const [filas, total] = await Promise.all([
      this.db.client.oferta.findMany({
        where,
        include: {
          cupo: { include: { profesional: { select: { nombre: true } }, especialidad: { select: { nombre: true } } } },
          ofrecidaPorUsuario: { select: { nombre: true } },
          respondidaPorUsuario: { select: { nombre: true } },
        },
        orderBy: [{ ofrecidaEn: 'desc' }, { id: 'desc' }],
        take: limite,
        skip: desplazamiento,
      }),
      this.db.client.oferta.count({ where }),
    ]);

    return {
      total,
      items: filas.map((o) => ({
        id: Number(o.id),
        cupoId: Number(o.cupoId),
        orden: o.orden,
        pacienteId: o.pacienteId,
        respuesta: o.respuesta as OfertaHistorial['respuesta'],
        motivo: o.motivo,
        ofrecidaEn: o.ofrecidaEn,
        ofrecidaPor: { id: o.ofrecidaPor, nombre: o.ofrecidaPorUsuario.nombre },
        respondidaEn: o.respondidaEn,
        respondidaPor: o.respondidaPor ? { id: o.respondidaPor, nombre: o.respondidaPorUsuario!.nombre } : null,
        cupo: {
          inicio: o.cupo.inicio,
          box: o.cupo.box,
          profesional: o.cupo.profesional.nombre,
          especialidad: o.cupo.especialidad.nombre,
        },
      })),
    };
  }
}
