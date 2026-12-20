import { CitaDelDia } from '../entities/cita-del-dia.entity';

export abstract class AgendaQueryPort {
  /** Citas del centro cuyo inicio cae en el día (hora de pared), ordenadas por box y hora. */
  abstract citasDelDia(centroId: string, fecha: string, profesionalId?: string): Promise<CitaDelDia[]>;
}
