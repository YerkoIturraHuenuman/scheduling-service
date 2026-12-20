import { Cita, EstadoCita } from '../entities/cita.entity';

export abstract class CitasRepositoryPort {
  /** Busca la cita y la bloquea hasta terminar la transacción (evita dos cambios simultáneos). */
  abstract obtenerParaActualizar(citaId: string): Promise<Cita | null>;

  /** Cambia el estado y deja la bitácora. Falla si otro proceso cambió el estado antes. */
  abstract guardarTransicion(
    cita: Cita,
    desde: EstadoCita,
    usuarioId: string,
    en: Date,
  ): Promise<void>;
}
