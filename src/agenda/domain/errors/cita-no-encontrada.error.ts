export class CitaNoEncontradaError extends Error {
  readonly kind = 'not_found' as const;
  readonly code = 'CITA_NO_ENCONTRADA';
  constructor(citaId: string) {
    super(`No existe la cita ${citaId}.`);
  }
}
