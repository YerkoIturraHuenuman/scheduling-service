import { InvalidTransitionError } from '../errors/invalid-transition.error';
import { cancellationReleasesSlot } from './slot.entity';
import { canTransition, allowedTransitions } from './appointment-status';
import { APPOINTMENT_STATUSES } from '../constants/appointment.entity.constants';
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export class Appointment {
  constructor(
    readonly id: string,
    readonly centerId: string,
    readonly professionalId: string,
    readonly room: string,
    readonly specialtyCode: number,
    readonly patientId: string,
    readonly startsAt: Date,
    readonly durationMin: number,
    readonly status: AppointmentStatus,
  ) {}

  get endsAt(): Date {
    return new Date(this.startsAt.getTime() + this.durationMin * 60_000);
  }

  transitionTo(to: AppointmentStatus, now: Date): { appointment: Appointment; releasesSlot: boolean } {
    if (!canTransition(this.status, to)) {
      throw new InvalidTransitionError(this.id, this.status, to, [...allowedTransitions(this.status)]);
    }
    const appointment = new Appointment(
      this.id, this.centerId, this.professionalId, this.room, this.specialtyCode,
      this.patientId, this.startsAt, this.durationMin, to,
    );
    return { appointment, releasesSlot: to === 'cancelled' && cancellationReleasesSlot(this.startsAt, now) };
  }
}
