/** Persona de la lista de espera a quien se puede ofrecer un cupo (vista propia del módulo de ofertas). */
export interface CandidatoOferta {
  posicion: number;
  listaEsperaId: number;
  pacienteId: string;
  tipoIdentificador: number;
  prioridad: string;
  fechaIngreso: string;
  motivo: string;
}

export interface OmitidoOferta {
  pacienteId: string;
  prioridad: string;
  fechaIngreso: string;
  motivo: string;
}

export interface CandidatosDeCupo {
  candidatos: CandidatoOferta[];
  totalElegibles: number;
  omitidos: OmitidoOferta[];
}
