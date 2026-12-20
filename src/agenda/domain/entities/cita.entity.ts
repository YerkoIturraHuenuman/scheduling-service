export const ESTADOS_CITA = ['agendada', 'confirmada', 'llego', 'atendida', 'cancelada', 'no_asistio'] as const;
export type EstadoCita = (typeof ESTADOS_CITA)[number];

/** Una cita del centro. Fechas como hora de pared del centro. */
export class Cita {
  constructor(
    readonly id: string,
    readonly centroId: string,
    readonly profesionalId: string,
    readonly box: string,
    readonly especialidadCodigo: number,
    readonly pacienteId: string,
    readonly inicio: Date,
    readonly duracionMin: number,
    readonly estado: EstadoCita,
  ) {}

  get fin(): Date {
    return new Date(this.inicio.getTime() + this.duracionMin * 60_000);
  }
}
