import { EntradaListaEspera } from './entrada-lista-espera';

export interface Candidato extends EntradaListaEspera {
  posicion: number;
  motivo: string;
}

/** Quien espera la misma especialidad en el mismo centro pero se salta, con la razón. */
export interface Omitido {
  pacienteId: string;
  prioridad: string;
  fechaIngreso: string;
  motivo: string;
}
