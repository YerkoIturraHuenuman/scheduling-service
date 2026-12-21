import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/localTime';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { NoShowRiskRules } from '../../domain/rules/noShowRisk.rules';
import { ScheduleQueryPort } from '../../domain/ports/scheduleQuery.port';
import { AttendanceHistoryPort } from '../../domain/ports/attendanceHistory.port';
import { ReminderCandidatesQuery, AppointmentToRemindDto } from '../dto/reminderCandidates.dto';
import { RemindersFilterMapper } from '../mappers/remindersFilter.mapper';

@Injectable()
export class GetAppointmentsToRemindUseCase {
  constructor(
    private readonly schedule: ScheduleQueryPort,
    private readonly history: AttendanceHistoryPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(q: ReminderCandidatesQuery): Promise<AppointmentToRemindDto[]> {
    const filter = RemindersFilterMapper.toModel(q);
    const now = this.clock.now();
    const appointments = (await this.schedule.dayAppointments(filter.centerId, filter.date)).filter(
      (c) => c.status === 'scheduled' && c.startsAt.getTime() > now.getTime(),
    );
    const { from, to } = NoShowRiskRules.riskWindow(now);
    const noShows = await this.history.noShowsByPatient(
      [...new Set(appointments.map((c) => c.patientId))],
      from,
      to,
    );
    return appointments.map((c) => {
      const n = noShows.get(c.patientId) ?? 0;
      return {
        appointmentId: c.id,
        patientId: c.patientId,
        identifierType: c.identifierType,
        startsAt: toLocalIso(c.startsAt),
        professional: c.professionalName,
        specialty: c.specialtyName,
        room: c.room,
        noShows90d: n,
        noShowRisk: NoShowRiskRules.isNoShowRisk(n),
      };
    });
  }
}
