import { ClockPort } from '@/shared/application/ports/clock.port';
import { CitaDelDia } from '../../domain/entities/cita-del-dia.entity';
import { AgendaQueryPort } from '../../domain/ports/agenda-query.port';
import { HistorialAsistenciaPort } from '../../domain/ports/historial-asistencia.port';
import { ObtenerAgendaDelDiaUseCase } from './obtener-agenda-del-dia.use-case';

const cita = (id: string, box: string, pacienteId: string, estado: CitaDelDia['estado']): CitaDelDia => ({
  id,
  profesionalId: `PROF-${box}`,
  profesionalNombre: `Prof ${box}`,
  box,
  especialidadCodigo: 3,
  especialidadNombre: 'Cardiología',
  tipoConsultaCodigo: 1,
  tipoConsultaNombre: 'Primera consulta',
  pacienteId,
  tipoIdentificador: 7,
  inicio: new Date('2026-12-16T09:00:00Z'),
  fin: new Date('2026-12-16T09:30:00Z'),
  duracionMin: 30,
  estado,
  origen: 'agenda',
});

describe('ObtenerAgendaDelDiaUseCase', () => {
  let ventanaUsada: { desde: string; hasta: string } | undefined;

  const build = (citas: CitaDelDia[], inasistencias: Record<string, number>) => {
    const agenda = { citasDelDia: async () => citas } as unknown as AgendaQueryPort;
    const historial = {
      inasistenciasPorPaciente: async (_ids: string[], desde: string, hasta: string) => {
        ventanaUsada = { desde, hasta };
        return new Map(Object.entries(inasistencias));
      },
    } as unknown as HistorialAsistenciaPort;
    const clock = { now: () => new Date('2026-12-16T12:00:00Z') } as ClockPort;
    return new ObtenerAgendaDelDiaUseCase(agenda, historial, clock);
  };

  it('CA5: abre la agenda del 16-12 y PAC-052 aparece con la marca de riesgo', async () => {
    const uc = build([cita('CIT-1', 'B1', 'PAC-052', 'confirmada'), cita('CIT-2', 'B2', 'PAC-001', 'agendada')], {
      'PAC-052': 2,
      'PAC-001': 1,
    });
    const res = await uc.execute({ fecha: '2026-12-16', centroId: 'CEN-01' });
    const pac = res.boxes.flatMap((b) => b.citas).map((c) => c.paciente);
    expect(pac.find((p) => p.id === 'PAC-052')).toMatchObject({ riesgoInasistencia: true, inasistencias90d: 2 });
    expect(pac.find((p) => p.id === 'PAC-001')?.riesgoInasistencia).toBe(false);
  });

  it('mide el riesgo desde la fecha de referencia, aunque se consulte otro día', async () => {
    const uc = build([cita('CIT-1', 'B1', 'PAC-052', 'agendada')], { 'PAC-052': 2 });
    await uc.execute({ fecha: '2026-12-18', centroId: 'CEN-01' });
    expect(ventanaUsada).toEqual({ desde: '2026-09-17', hasta: '2026-12-16' });
  });

  it('agrupa por box y profesional y resume por estado', async () => {
    const uc = build(
      [cita('CIT-1', 'B1', 'PAC-1', 'atendida'), cita('CIT-2', 'B1', 'PAC-2', 'atendida'), cita('CIT-3', 'B2', 'PAC-3', 'cancelada')],
      {},
    );
    const res = await uc.execute({ fecha: '2026-12-16', centroId: 'CEN-01' });
    expect(res.boxes).toHaveLength(2);
    expect(res.boxes[0].citas).toHaveLength(2);
    expect(res.resumen).toEqual({ total: 3, porEstado: { atendida: 2, cancelada: 1 } });
  });
});
