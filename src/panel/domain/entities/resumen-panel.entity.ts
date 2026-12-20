export type MotivoPerdida =
  | 'no_asistio'
  | 'cancelacion_tardia'
  | 'cancelada_sin_dato_de_aviso'
  | 'cupo_liberado_no_recuperado'
  | 'cupo_recuperado';

export const ETIQUETA_MOTIVO: Record<MotivoPerdida, string> = {
  no_asistio: 'No asistió (la hora ya pasó, no libera cupo)',
  cancelacion_tardia: 'Canceló con menos de 60 minutos de aviso (no libera cupo)',
  cancelada_sin_dato_de_aviso: 'Canceló, pero el dato no trae la hora del aviso',
  cupo_liberado_no_recuperado: 'Cupo liberado que nadie ocupó',
  cupo_recuperado: 'Cupo liberado y recuperado desde la lista de espera',
};

export interface ResumenCupos {
  liberados: number;
  recuperados: number;
  /** Abiertos con la hora de inicio todavía por delante. */
  enGestion: number;
  /** Abiertos cuya hora ya pasó sin recuperarse. */
  perdidos: number;
  perdidosSinOfertas: number;
  /** recuperados / liberados, entre 0 y 1 (null si no hubo cupos). */
  tasaRecuperacion: number | null;
}

export interface ResumenOfertas {
  total: number;
  aceptadas: number;
  rechazadas: number;
  noContestadas: number;
  pendientes: number;
  tasaAceptacion: number | null;
}

export interface ResumenHoras {
  agendadas: number;
  perdidas: number;
  recuperadas: number;
  /** Horas que quedaron sin usar después de recuperar (perdidas - recuperadas). */
  perdidasNetas: number;
  porcentajePerdidas: number | null;
  porcentajePerdidasNetas: number | null;
}

export interface PerdidaPorMotivo {
  motivo: MotivoPerdida;
  etiqueta: string;
  citas: number;
  horas: number;
}

export interface ResumenPanel {
  cupos: ResumenCupos;
  ofertas: ResumenOfertas;
  horas: ResumenHoras;
  perdidasPorMotivo: PerdidaPorMotivo[];
}

export interface OfertaHistorial {
  id: number;
  cupoId: number;
  orden: number;
  pacienteId: string;
  respuesta: string;
  motivo: string;
  ofrecidaEn: Date;
  ofrecidaPor: { id: string; nombre: string };
  respondidaEn: Date | null;
  respondidaPor: { id: string; nombre: string } | null;
  cupo: { inicio: Date; box: string; profesional: string; especialidad: string };
}

/** Divide sin lanzar: sin datos no hay tasa. */
export function proporcion(parte: number, total: number): number | null {
  return total > 0 ? Math.round((parte / total) * 1000) / 1000 : null;
}
