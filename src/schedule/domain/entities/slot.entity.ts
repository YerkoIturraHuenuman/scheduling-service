import { Appointment } from './appointment.entity';
import { RELEASE_MINIMUM_MINUTES } from '../constants/slot.entity.constants';

export function cancellationReleasesSlot(startsAt: Date, cancellationMoment: Date): boolean {
  const remainingMinutes = (startsAt.getTime() - cancellationMoment.getTime()) / 60_000;
  return remainingMinutes >= RELEASE_MINIMUM_MINUTES;
}

export type SlotStatus = 'open' | 'recovered';

export interface Slot {
  id: number;
  appointmentId: string;
  centerId: string;
  professionalId: string;
  room: string;
  specialtyCode: number;
  startsAt: Date;
  endsAt: Date;
  status: SlotStatus;
  releasedAt: Date;
  releasedBy: string;
}

export type NewSlot = Pick<Slot, 'appointmentId' | 'centerId' | 'professionalId' | 'room' | 'specialtyCode' | 'startsAt' | 'endsAt'>;

export function slotFromAppointment(appointment: Appointment): NewSlot {
  return {
    appointmentId: appointment.id,
    centerId: appointment.centerId,
    professionalId: appointment.professionalId,
    room: appointment.room,
    specialtyCode: appointment.specialtyCode,
    startsAt: appointment.startsAt,
    endsAt: appointment.endsAt,
  };
}
