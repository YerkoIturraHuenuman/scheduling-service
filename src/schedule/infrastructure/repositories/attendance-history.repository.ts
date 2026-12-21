import { Injectable } from '@nestjs/common';
import { addDays, toLocalDate } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { AttendanceHistoryPort } from '../../domain/ports/attendance-history.port';

@Injectable()
export class AttendanceHistoryRepository extends AttendanceHistoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async noShowsByPatient(
    patientIds: string[],
    from: string,
    to: string,
  ): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    if (patientIds.length === 0) return result;
    const startsAt = new Date(`${from}T00:00:00Z`);
    const endsAt = new Date(`${to}T00:00:00Z`);

    const [history, schedule] = await Promise.all([
      this.db.client.attendanceHistory.findMany({
        where: { finalStatus: 'no_show', patientId: { in: patientIds }, date: { gte: startsAt, lte: endsAt } },
        select: { patientId: true, date: true },
      }),
      this.db.client.appointment.findMany({
        where: { status: 'no_show', patientId: { in: patientIds }, startsAt: { gte: startsAt, lt: addDays(endsAt, 1) } },
        select: { patientId: true, startsAt: true },
      }),
    ]);

    const days = new Map<string, Set<string>>();
    for (const { patientId, date } of [
      ...history,
      ...schedule.map((c) => ({ patientId: c.patientId, date: c.startsAt })),
    ]) {
      if (!days.has(patientId)) days.set(patientId, new Set());
      days.get(patientId)!.add(toLocalDate(date));
    }
    for (const [patientId, dates] of days) result.set(patientId, dates.size);
    return result;
  }
}
