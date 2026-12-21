import { AppointmentStatus } from './appointment.entity';
import { TRANSITIONS } from '../constants/appointmentStatus.constants';

export function allowedTransitions(from: AppointmentStatus): readonly AppointmentStatus[] {
  return TRANSITIONS[from];
}

export function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean {
  return TRANSITIONS[from].includes(to);
}
