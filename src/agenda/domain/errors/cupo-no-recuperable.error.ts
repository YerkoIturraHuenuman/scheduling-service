export class CupoNoRecuperableError extends Error {
  readonly kind = 'conflict' as const;
  readonly code = 'CUPO_NO_RECUPERABLE';
  constructor(cupoId: number, motivo: string) {
    super(`El cupo ${cupoId} no se puede recuperar: ${motivo}.`);
  }
}
