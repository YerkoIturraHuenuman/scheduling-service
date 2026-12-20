export class CupoNoEncontradoError extends Error {
  readonly kind = 'not_found' as const;
  readonly code = 'CUPO_NO_ENCONTRADO';
  constructor(cupoId: number | string) {
    super(`No existe el cupo ${cupoId}.`);
  }
}
