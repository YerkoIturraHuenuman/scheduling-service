import { ClockPort } from '@/shared/application/ports/clock.port';
import { DailyAppointment } from '../../../domain/entities/dailyAppointment.entity';
import { SchedulePageCriteria, SchedulePageResult, ScheduleQueryPort } from '../../../domain/ports/scheduleQuery.port';
import { AttendanceHistoryPort } from '../../../domain/ports/attendanceHistory.port';
import { GetDailyScheduleUseCase } from '../getDailySchedule.useCase';

const appointment = (id: string, room: string, patientId: string, status: DailyAppointment['status']): DailyAppointment => ({
  id,
  professionalId: `PROF-${room}`,
  professionalName: `Prof ${room}`,
  room,
  specialtyCode: 3,
  specialtyName: 'Cardiología',
  consultationTypeCode: 1,
  consultationTypeName: 'Primera consulta',
  patientId,
  identifierType: 7,
  startsAt: new Date('2026-12-16T09:00:00Z'),
  endsAt: new Date('2026-12-16T09:30:00Z'),
  durationMin: 30,
  status,
  origin: 'schedule',
  slotStatus: null,
  slotId: null,
  recoveredFrom: null,
});

describe('GetDailyScheduleUseCase', () => {
  let usedWindow: { from: string; to: string } | undefined;

  const build = (appointments: DailyAppointment[], noShows: Record<string, number>) => {
    const schedule = {
      dayAppointments: async () => appointments,
      schedulePage: async (criteria: SchedulePageCriteria): Promise<SchedulePageResult> => {
        const scoped = appointments.filter((c) => !criteria.professionalId || c.professionalId === criteria.professionalId);
        const byStatus: Record<string, number> = {};
        for (const c of scoped) byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
        const filtered = scoped.filter((c) => !criteria.status || c.status === criteria.status);
        const groups = [...new Map(filtered.map((c) => [`${c.room}|${c.professionalId}`, c])).keys()];
        const pageGroups = new Set(groups.slice(criteria.offset, criteria.offset + criteria.limit));
        const page = filtered.filter((c) => pageGroups.has(`${c.room}|${c.professionalId}`));
        const nextOffset = groups.length > criteria.offset + criteria.limit ? criteria.offset + criteria.limit : null;
        const professionals = [...new Map(appointments.map((c) => [c.professionalId, { id: c.professionalId, name: c.professionalName }])).values()];
        return { appointments: page, nextOffset, summary: { total: scoped.length, byStatus }, professionals };
      },
    } as unknown as ScheduleQueryPort;
    const history = {
      noShowsByPatient: async (_ids: string[], from: string, to: string) => {
        usedWindow = { from, to };
        return new Map(Object.entries(noShows));
      },
    } as unknown as AttendanceHistoryPort;
    const clock = { now: () => new Date('2026-12-16T12:00:00Z') } as ClockPort;
    return new GetDailyScheduleUseCase(schedule, history, clock);
  };

  it('CA5: opens the 16-12 schedule and PAC-052 appears with the risk mark', async () => {
    const uc = build([appointment('CIT-1', 'B1', 'PAC-052', 'confirmed'), appointment('CIT-2', 'B2', 'PAC-001', 'scheduled')], {
      'PAC-052': 2,
      'PAC-001': 1,
    });
    const res = await uc.execute({ date: '2026-12-16', centerId: 'CEN-01' });
    const pac = res.rooms.flatMap((b) => b.appointments).map((c) => c.patient);
    expect(pac.find((p) => p.id === 'PAC-052')).toMatchObject({ noShowRisk: true, noShows90d: 2 });
    expect(pac.find((p) => p.id === 'PAC-001')?.noShowRisk).toBe(false);
  });

  it('measures the risk from the reference date, even when another day is queried', async () => {
    const uc = build([appointment('CIT-1', 'B1', 'PAC-052', 'scheduled')], { 'PAC-052': 2 });
    await uc.execute({ date: '2026-12-18', centerId: 'CEN-01' });
    expect(usedWindow).toEqual({ from: '2026-09-17', to: '2026-12-16' });
  });

  it('groups by room and professional and summarizes by status', async () => {
    const uc = build(
      [appointment('CIT-1', 'B1', 'PAC-1', 'attended'), appointment('CIT-2', 'B1', 'PAC-2', 'attended'), appointment('CIT-3', 'B2', 'PAC-3', 'cancelled')],
      {},
    );
    const res = await uc.execute({ date: '2026-12-16', centerId: 'CEN-01' });
    expect(res.rooms).toHaveLength(2);
    expect(res.rooms[0].appointments).toHaveLength(2);
    expect(res.summary).toEqual({ total: 3, byStatus: { attended: 2, cancelled: 1 } });
    expect(res.nextCursor).toBeNull();
  });

  it('paginates room groups with a cursor and filters on the server without losing the full summary', async () => {
    const uc = build(
      [
        appointment('CIT-1', 'B1', 'PAC-1', 'attended'),
        appointment('CIT-2', 'B2', 'PAC-2', 'cancelled'),
        appointment('CIT-3', 'B3', 'PAC-3', 'cancelled'),
      ],
      {},
    );
    const first = await uc.execute({ date: '2026-12-16', centerId: 'CEN-01', limit: 2 });
    expect(first.rooms).toHaveLength(2);
    expect(first.nextCursor).toBe('2');
    expect(first.summary).toEqual({ total: 3, byStatus: { attended: 1, cancelled: 2 } });

    const second = await uc.execute({ date: '2026-12-16', centerId: 'CEN-01', limit: 2, cursor: first.nextCursor! });
    expect(second.rooms).toHaveLength(1);
    expect(second.nextCursor).toBeNull();

    const filtered = await uc.execute({ date: '2026-12-16', centerId: 'CEN-01', status: 'cancelled' });
    expect(filtered.rooms.flatMap((r) => r.appointments).map((c) => c.id)).toEqual(['CIT-2', 'CIT-3']);
    expect(filtered.summary).toEqual({ total: 3, byStatus: { attended: 1, cancelled: 2 } });
  });
});
