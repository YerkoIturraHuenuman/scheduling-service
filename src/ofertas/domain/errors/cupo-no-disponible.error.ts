export class CupoNoDisponibleError extends Error {
  readonly kind = 'conflict' as const;
  readonly code = 'CUPO_NO_DISPONIBLE';
  constructor(cupoId: number, motivo: 'recuperado' | 'vencido') {
    super(
      motivo === 'recuperado'
        ? `El cupo ${cupoId} ya fue recuperado.`
        : `El cupo ${cupoId} ya no se puede ofrecer: su hora de inicio ya pasó.`,
    );
  }
}
