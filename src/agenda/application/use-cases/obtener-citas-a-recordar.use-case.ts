import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { esRiesgoDeInasistencia, ventanaDeRiesgo } from '../../domain/entities/riesgo-inasistencia';
import { AgendaQueryPort } from '../../domain/ports/agenda-query.port';
import { HistorialAsistenciaPort } from '../../domain/ports/historial-asistencia.port';
import { CandidatasRecordatorioQuery, CitaARecordarDto } from '../dto/candidatas-recordatorio.dto';

/**
 * Citas del día que todavía no confirmó la persona ("agendada") y que aún no empiezan,
 * con su historial de inasistencias. El servicio de notificaciones decide el orden de contacto.
 */
@Injectable()
export class ObtenerCitasARecordarUseCase {
  constructor(
    private readonly agenda: AgendaQueryPort,
    private readonly historial: HistorialAsistenciaPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(q: CandidatasRecordatorioQuery): Promise<CitaARecordarDto[]> {
    const ahora = this.clock.now();
    const citas = (await this.agenda.citasDelDia(q.centroId, q.fecha)).filter(
      (c) => c.estado === 'agendada' && c.inicio.getTime() > ahora.getTime(),
    );
    const { desde, hasta } = ventanaDeRiesgo(ahora);
    const inasistencias = await this.historial.inasistenciasPorPaciente(
      [...new Set(citas.map((c) => c.pacienteId))],
      desde,
      hasta,
    );
    return citas.map((c) => {
      const n = inasistencias.get(c.pacienteId) ?? 0;
      return {
        citaId: c.id,
        pacienteId: c.pacienteId,
        tipoIdentificador: c.tipoIdentificador,
        inicio: toLocalIso(c.inicio),
        profesional: c.profesionalNombre,
        especialidad: c.especialidadNombre,
        box: c.box,
        inasistencias90d: n,
        riesgoInasistencia: esRiesgoDeInasistencia(n),
      };
    });
  }
}
