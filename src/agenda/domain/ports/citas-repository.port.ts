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

  /** Cita no cancelada del paciente que se cruza con [inicio, fin), si existe (R4). */
  abstract buscarCitaQueSeCruza(pacienteId: string, inicio: Date, fin: Date): Promise<string | null>;

  /** Crea la cita de quien aceptó el cupo, en el mismo profesional, box y horario. */
  abstract crearDesdeCupo(datos: {
    centroId: string;
    profesionalId: string;
    box: string;
    especialidadCodigo: number;
    tipoConsultaCodigo: number;
    pacienteId: string;
    tipoIdentificador: number;
    inicio: Date;
    duracionMin: number;
  }): Promise<string>;
}
