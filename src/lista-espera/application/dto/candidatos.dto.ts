import { Candidato, Omitido } from '../../domain/entities/candidato.entity';

export interface BuscarCandidatosInput {
  centroId: string;
  especialidadCodigo: number;
  inicio: Date;
  fin: Date;
  excluirPacienteIds?: string[];
  limite?: number;
}

export interface CandidatosResultado {
  candidatos: Candidato[];
  totalElegibles: number;
  omitidos: Omitido[];
}
