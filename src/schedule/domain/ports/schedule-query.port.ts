import { AppointmentStatus } from '../entities/appointment.entity';
import { DailyAppointment } from '../entities/daily-appointment.entity';

export interface SchedulePageCriteria {
  centerId: string;
  date: string;
  professionalId?: string;
  status?: AppointmentStatus;
  offset: number;
  limit: number;
}

export interface SchedulePageResult {
  appointments: DailyAppointment[];
  nextOffset: number | null;
  summary: { total: number; byStatus: Record<string, number> };
  professionals: { id: string; name: string }[];
}

export abstract class ScheduleQueryPort {
  abstract dayAppointments(centerId: string, date: string, professionalId?: string): Promise<DailyAppointment[]>;
  abstract schedulePage(criteria: SchedulePageCriteria): Promise<SchedulePageResult>;
}
