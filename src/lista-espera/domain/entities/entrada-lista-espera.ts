export type Prioridad = 'Alta' | 'Media' | 'Baja';

export const RANK_PRIORIDAD: Record<Prioridad, number> = { Alta: 1, Media: 2, Baja: 3 };

export interface EntradaListaEspera {
  id: number;
  pacienteId: string;
  tipoIdentificador: number;
  especialidadCodigo: number;
  centroId: string;
  prioridad: Prioridad;
  /** AAAA-MM-DD */
  fechaIngreso: string;
}

/**
 * R3: la lista de espera se ordena por prioridad clínica (Alta, Media, Baja) y, a igual prioridad,
 * por la fecha de ingreso más antigua. El desempate final por paciente hace el orden determinista.
 *
 * Esta función es la especificación de la regla. En producción el orden lo resuelve Postgres con el
 * índice `lista_espera_orden_idx` (mismo criterio); una prueba de integración comprueba que coinciden.
 */
export function compararPorPrioridadClinica(
  a: Pick<EntradaListaEspera, 'prioridad' | 'fechaIngreso' | 'pacienteId'>,
  b: Pick<EntradaListaEspera, 'prioridad' | 'fechaIngreso' | 'pacienteId'>,
): number {
  return (
    RANK_PRIORIDAD[a.prioridad] - RANK_PRIORIDAD[b.prioridad] ||
    a.fechaIngreso.localeCompare(b.fechaIngreso) ||
    a.pacienteId.localeCompare(b.pacienteId)
  );
}

export function ordenarListaEspera<T extends Pick<EntradaListaEspera, 'prioridad' | 'fechaIngreso' | 'pacienteId'>>(
  entradas: readonly T[],
): T[] {
  return [...entradas].sort(compararPorPrioridadClinica);
}

/** Texto para la secretaria: por qué esta persona va en esta posición. */
export function explicarPosicion(
  e: Pick<EntradaListaEspera, 'prioridad' | 'fechaIngreso'>,
  posicion: number,
  totalElegibles: number,
): string {
  const [y, m, d] = e.fechaIngreso.split('-');
  const desde = `${d}-${m}-${y}`;
  const detalle =
    posicion === 1
      ? 'es la primera: mayor prioridad clínica y, a igual prioridad, la más antigua'
      : `va ${posicion}.º de ${totalElegibles} elegibles`;
  return `Prioridad ${e.prioridad}, en espera desde ${desde}; ${detalle}.`;
}
