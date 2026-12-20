import { Cita } from './cita.entity';

/**
 * R2: un cupo queda liberado cuando una cita se cancela y faltan 60 minutos o más para su hora de inicio.
 * Un no_asistio no libera cupo porque la hora ya pasó.
 */
export const MINUTOS_MINIMOS_PARA_LIBERAR = 60;

export function cancelacionLiberaCupo(inicio: Date, momentoCancelacion: Date): boolean {
  const minutosRestantes = (inicio.getTime() - momentoCancelacion.getTime()) / 60_000;
  return minutosRestantes >= MINUTOS_MINIMOS_PARA_LIBERAR;
}

export type EstadoCupo = 'abierto' | 'recuperado';

export interface Cupo {
  id: number;
  citaId: string;
  centroId: string;
  profesionalId: string;
  box: string;
  especialidadCodigo: number;
  inicio: Date;
  fin: Date;
  estado: EstadoCupo;
  liberadoEn: Date;
  liberadoPor: string;
}

export type NuevoCupo = Pick<Cupo, 'citaId' | 'centroId' | 'profesionalId' | 'box' | 'especialidadCodigo' | 'inicio' | 'fin'>;

export function cupoDesdeCita(cita: Cita): NuevoCupo {
  return {
    citaId: cita.id,
    centroId: cita.centroId,
    profesionalId: cita.profesionalId,
    box: cita.box,
    especialidadCodigo: cita.especialidadCodigo,
    inicio: cita.inicio,
    fin: cita.fin,
  };
}
