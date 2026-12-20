export class PacienteConCitaError extends Error {
  readonly kind = 'conflict' as const;
  readonly code = 'PACIENTE_CON_CITA_EN_HORARIO';
  constructor(pacienteId: string, citaId: string) {
    super(`${pacienteId} ya tiene la cita ${citaId} a esa hora (R4).`);
  }
}
