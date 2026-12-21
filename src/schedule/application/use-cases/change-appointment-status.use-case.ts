import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { UnitOfWorkPort } from '@/shared/application/ports/unit-of-work.port';
import { slotFromAppointment } from '../../domain/entities/slot.entity';
import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { NoShowBeforeStartError } from '../../domain/errors/no-show-before-start.error';
import { AppointmentsRepositoryPort } from '../../domain/ports/appointments-repository.port';
import { SlotsRepositoryPort } from '../../domain/ports/slots-repository.port';
import { ChangeStatusBody, StatusChangeDto } from '../dto/change-status.dto';

@Injectable()
export class ChangeAppointmentStatusUseCase {
  constructor(
    private readonly appointments: AppointmentsRepositoryPort,
    private readonly slots: SlotsRepositoryPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(appointmentId: string, body: ChangeStatusBody, userId: string): Promise<StatusChangeDto> {
    return this.unitOfWork.run(async () => {
      const current = await this.appointments.getForUpdate(appointmentId);
      if (!current) throw new AppointmentNotFoundError(appointmentId);

      const now = this.clock.now();
      if (body.status === 'no_show' && now.getTime() < current.startsAt.getTime()) {
        throw new NoShowBeforeStartError(current.id, toLocalIso(current.startsAt).slice(11, 16));
      }
      const { appointment, releasesSlot } = current.transitionTo(body.status, now);
      await this.appointments.saveTransition(appointment, current.status, userId, now);

      const slot = releasesSlot ? await this.slots.create(slotFromAppointment(appointment), now, userId) : null;

      return {
        appointment: {
          id: appointment.id,
          previousStatus: current.status,
          status: appointment.status,
          startsAt: toLocalIso(appointment.startsAt),
        },
        releasedSlot: slot && {
          id: slot.id,
          appointmentId: slot.appointmentId,
          centerId: slot.centerId,
          specialtyCode: slot.specialtyCode,
          startsAt: toLocalIso(slot.startsAt),
          endsAt: toLocalIso(slot.endsAt),
          status: slot.status,
        },
      };
    });
  }
}
