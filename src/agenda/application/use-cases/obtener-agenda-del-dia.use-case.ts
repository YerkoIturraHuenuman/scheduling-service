import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { esRiesgoDeInasistencia, ventanaDeRiesgo } from '../../domain/entities/riesgo-inasistencia';
import { AgendaQueryPort } from '../../domain/ports/agenda-query.port';
import { HistorialAsistenciaPort } from '../../domain/ports/historial-asistencia.port';
import { AgendaDelDiaDto, BoxAgendaDto } from '../dto/agenda-del-dia.dto';
import { ObtenerAgendaQuery } from '../dto/obtener-agenda.query';

@Injectable()
export class ObtenerAgendaDelDiaUseCase {
  constructor(
    private readonly agenda: AgendaQueryPort,
    private readonly historial: HistorialAsistenciaPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(query: ObtenerAgendaQuery): Promise<AgendaDelDiaDto> {
    const ahora = this.clock.now();
    const citas = await this.agenda.citasDelDia(query.centroId, query.fecha, query.profesionalId);

    // R7: el riesgo se mide desde la fecha de referencia (hoy del centro), no desde el día consultado
    const { desde, hasta } = ventanaDeRiesgo(ahora);
    const pacientes = [...new Set(citas.map((c) => c.pacienteId))];
    const inasistencias = await this.historial.inasistenciasPorPaciente(pacientes, desde, hasta);

    const boxes = new Map<string, BoxAgendaDto>();
    const porEstado: Record<string, number> = {};
    for (const c of citas) {
      const clave = `${c.box}|${c.profesionalId}`;
      if (!boxes.has(clave)) {
        boxes.set(clave, {
          box: c.box,
          profesional: { id: c.profesionalId, nombre: c.profesionalNombre },
          especialidad: { codigo: c.especialidadCodigo, nombre: c.especialidadNombre },
          citas: [],
        });
      }
      const n = inasistencias.get(c.pacienteId) ?? 0;
      boxes.get(clave)!.citas.push({
        id: c.id,
        inicio: toLocalIso(c.inicio),
        fin: toLocalIso(c.fin),
        duracionMin: c.duracionMin,
        estado: c.estado,
        origen: c.origen,
        tipoConsulta: { codigo: c.tipoConsultaCodigo, nombre: c.tipoConsultaNombre },
        paciente: {
          id: c.pacienteId,
          tipoIdentificador: c.tipoIdentificador,
          riesgoInasistencia: esRiesgoDeInasistencia(n),
          inasistencias90d: n,
        },
      });
      porEstado[c.estado] = (porEstado[c.estado] ?? 0) + 1;
    }

    return {
      fecha: query.fecha,
      centroId: query.centroId,
      fechaReferencia: toLocalIso(ahora),
      resumen: { total: citas.length, porEstado },
      boxes: [...boxes.values()],
    };
  }
}
