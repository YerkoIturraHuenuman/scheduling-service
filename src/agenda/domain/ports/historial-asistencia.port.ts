export abstract class HistorialAsistenciaPort {
  /**
   * Cantidad de días distintos con no_asistio por paciente en [desde, hasta] (AAAA-MM-DD, incluidos).
   * Suma el historial importado y las citas marcadas no_asistio en la agenda.
   */
  abstract inasistenciasPorPaciente(
    pacienteIds: string[],
    desde: string,
    hasta: string,
  ): Promise<Map<string, number>>;
}
