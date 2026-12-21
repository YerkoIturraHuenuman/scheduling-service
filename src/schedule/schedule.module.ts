import { Module } from '@nestjs/common';
import { ChangeAppointmentStatusUseCase } from './application/use-cases/change-appointment-status.use-case';
import { GetAppointmentsToRemindUseCase } from './application/use-cases/get-appointments-to-remind.use-case';
import { RecoverSlotUseCase } from './application/use-cases/recover-slot.use-case';
import { GetDailyScheduleUseCase } from './application/use-cases/get-daily-schedule.use-case';
import { ScheduleQueryPort } from './domain/ports/schedule-query.port';
import { AppointmentsRepositoryPort } from './domain/ports/appointments-repository.port';
import { SlotsRepositoryPort } from './domain/ports/slots-repository.port';
import { AttendanceHistoryPort } from './domain/ports/attendance-history.port';
import { ScheduleController } from './infrastructure/controllers/schedule.controller';
import { RemindersController } from './infrastructure/controllers/reminders.controller';
import { AppointmentsController } from './infrastructure/controllers/appointments.controller';
import { AppointmentsRepository } from './infrastructure/repositories/appointments.repository';
import { SlotsRepository } from './infrastructure/repositories/slots.repository';
import { ScheduleQueryRepository } from './infrastructure/repositories/schedule-query.repository';
import { AttendanceHistoryRepository } from './infrastructure/repositories/attendance-history.repository';

@Module({
  controllers: [ScheduleController, AppointmentsController, RemindersController],
  providers: [
    GetDailyScheduleUseCase,
    ChangeAppointmentStatusUseCase,
    RecoverSlotUseCase,
    GetAppointmentsToRemindUseCase,
    { provide: AppointmentsRepositoryPort, useClass: AppointmentsRepository },
    { provide: SlotsRepositoryPort, useClass: SlotsRepository },
    { provide: ScheduleQueryPort, useClass: ScheduleQueryRepository },
    { provide: AttendanceHistoryPort, useClass: AttendanceHistoryRepository },
  ],
  exports: [RecoverSlotUseCase],
})
export class ScheduleModule {}
