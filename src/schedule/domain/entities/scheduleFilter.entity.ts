import { AppointmentStatus } from './appointment.entity';

export interface ScheduleFilter {
  date: string;
  centerId: string;
  professionalId?: string;
  status?: AppointmentStatus;
  offset: number;
  limit: number;
}
