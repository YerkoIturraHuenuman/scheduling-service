export type RespuestaOferta = 'pendiente' | 'acepta' | 'rechaza' | 'no_contesta';
/** Respuestas que una persona puede registrar sobre una oferta pendiente. */
export const RESPUESTAS_REGISTRABLES = ['acepta', 'rechaza', 'no_contesta'] as const;
export type RespuestaRegistrable = (typeof RESPUESTAS_REGISTRABLES)[number];

export interface Oferta {
  id: number;
  cupoId: number;
  pacienteId: string;
  tipoIdentificador: number;
  listaEsperaId: number;
  orden: number;
  motivo: string;
  respuesta: RespuestaOferta;
  ofrecidaEn: Date;
  ofrecidaPor: string;
  respondidaEn: Date | null;
  respondidaPor: string | null;
}

export type NuevaOferta = Pick<Oferta, 'cupoId' | 'pacienteId' | 'listaEsperaId' | 'orden' | 'motivo'>;

export type EfectoDeRespuesta = 'recuperar_cupo' | 'pasar_a_la_siguiente';

/**
 * R5: si la persona rechaza o no contesta, el cupo pasa a la siguiente de la lista.
 * Si acepta, el cupo se recupera.
 */
export function efectoDeRespuesta(respuesta: RespuestaRegistrable): EfectoDeRespuesta {
  return respuesta === 'acepta' ? 'recuperar_cupo' : 'pasar_a_la_siguiente';
}
