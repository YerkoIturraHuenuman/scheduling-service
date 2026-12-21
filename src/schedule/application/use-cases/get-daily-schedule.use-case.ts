import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { isNoShowRisk, riskWindow } from '../../domain/entities/no-show-risk';
import { ScheduleQueryPort } from '../../domain/ports/schedule-query.port';
import { AttendanceHistoryPort } from '../../domain/ports/attendance-history.port';
import { DailyScheduleDto, ScheduleRoomDto } from '../dto/daily-schedule.dto';
import { GetScheduleQuery } from '../dto/get-schedule.query';

const DEFAULT_PAGE_SIZE = 12;

@Injectable()
export class GetDailyScheduleUseCase {
  constructor(
    private readonly schedule: ScheduleQueryPort,
    private readonly history: AttendanceHistoryPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(query: GetScheduleQuery): Promise<DailyScheduleDto> {
    const now = this.clock.now();
    const offset = query.cursor ? Number.parseInt(query.cursor, 10) : 0;
    const page = await this.schedule.schedulePage({
      centerId: query.centerId,
      date: query.date,
      professionalId: query.professionalId,
      status: query.status,
      offset,
      limit: query.limit ?? DEFAULT_PAGE_SIZE,
    });

    const { from, to } = riskWindow(now);
    const patients = [...new Set(page.appointments.map((c) => c.patientId))];
    const noShows = await this.history.noShowsByPatient(patients, from, to);

    const rooms = new Map<string, ScheduleRoomDto>();
    for (const c of page.appointments) {
      const key = `${c.room}|${c.professionalId}`;
      if (!rooms.has(key)) {
        rooms.set(key, {
          room: c.room,
          professional: { id: c.professionalId, name: c.professionalName },
          specialty: { code: c.specialtyCode, name: c.specialtyName },
          appointments: [],
        });
      }
      const n = noShows.get(c.patientId) ?? 0;
      rooms.get(key)!.appointments.push({
        id: c.id,
        startsAt: toLocalIso(c.startsAt),
        endsAt: toLocalIso(c.endsAt),
        durationMin: c.durationMin,
        status: c.status,
        origin: c.origin,
        slotStatus: c.slotStatus,
        slotId: c.slotId,
        recoveredFrom: c.recoveredFrom,
        consultationType: { code: c.consultationTypeCode, name: c.consultationTypeName },
        patient: {
          id: c.patientId,
          identifierType: c.identifierType,
          noShowRisk: isNoShowRisk(n),
          noShows90d: n,
        },
      });
    }

    return {
      date: query.date,
      centerId: query.centerId,
      referenceDate: toLocalIso(now),
      summary: page.summary,
      rooms: [...rooms.values()],
      nextCursor: page.nextOffset !== null ? String(page.nextOffset) : null,
      professionals: page.professionals,
    };
  }
}
