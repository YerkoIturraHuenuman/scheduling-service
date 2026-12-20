import { EstadoCita } from './cita.entity';

/**
 * R1: agendada → confirmada → llegó → atendida.
 * Desde agendada o confirmada se puede pasar a cancelada o no_asistio. Todo otro cambio se rechaza.
 */
const TRANSICIONES: Record<EstadoCita, readonly EstadoCita[]> = {
  agendada: ['confirmada', 'cancelada', 'no_asistio'],
  confirmada: ['llego', 'cancelada', 'no_asistio'],
  llego: ['atendida'],
  atendida: [],
  cancelada: [],
  no_asistio: [],
};

export function transicionesPermitidas(desde: EstadoCita): readonly EstadoCita[] {
  return TRANSICIONES[desde];
}

export function puedeTransicionar(desde: EstadoCita, hacia: EstadoCita): boolean {
  return TRANSICIONES[desde].includes(hacia);
}
