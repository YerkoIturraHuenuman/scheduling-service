export abstract class RecuperacionCupoPort {
  /** Convierte la aceptación en una cita en el horario del cupo y saca a la persona de la espera activa. */
  abstract recuperar(datos: {
    cupoId: number;
    pacienteId: string;
    tipoIdentificador: number;
    centroId: string;
    especialidadCodigo: number;
  }): Promise<{ citaId: string }>;
}
