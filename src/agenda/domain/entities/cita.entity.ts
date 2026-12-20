import { TransicionInvalidaError } from '../errors/transicion-invalida.error';
import { cancelacionLiberaCupo } from './cupo.entity';
import { puedeTransicionar, transicionesPermitidas } from './estado-cita';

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

  /**
   * R1 + R2. Devuelve la cita con el nuevo estado y si el cambio libera un cupo.
   * No muta: el estado actual solo cambia cuando el repositorio lo persiste.
   */
  transicionarA(hacia: EstadoCita, ahora: Date): { cita: Cita; liberaCupo: boolean } {
    if (!puedeTransicionar(this.estado, hacia)) {
      throw new TransicionInvalidaError(this.id, this.estado, hacia, [...transicionesPermitidas(this.estado)]);
    }
    const cita = new Cita(
      this.id, this.centroId, this.profesionalId, this.box, this.especialidadCodigo,
      this.pacienteId, this.inicio, this.duracionMin, hacia,
    );
    return { cita, liberaCupo: hacia === 'cancelada' && cancelacionLiberaCupo(this.inicio, ahora) };
  }
}
