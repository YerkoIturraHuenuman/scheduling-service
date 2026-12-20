import { EntradaListaEspera } from '../entities/entrada-lista-espera';

export interface CriterioCandidatos {
  centroId: string;
  especialidadCodigo: number;
  /** Intervalo del cupo: no se ofrece a quien ya tiene otra cita que se cruce con él (R4). */
  inicio: Date;
  fin: Date;
  excluirPacienteIds: string[];
}

export abstract class ListaEsperaRepositoryPort {
  /** R3 + R4 resueltos en la base: orden por índice y LIMIT. */
  abstract buscarCandidatos(criterio: CriterioCandidatos, limite: number): Promise<EntradaListaEspera[]>;
  abstract contarElegibles(criterio: CriterioCandidatos): Promise<number>;
  abstract buscarOmitidosPorConflicto(
    criterio: CriterioCandidatos,
    limite: number,
  ): Promise<Array<EntradaListaEspera & { citaId: string; citaInicio: Date }>>;
  abstract listar(
    filtro: { centroId: string; especialidadCodigo?: number },
    limite: number,
    desplazamiento: number,
  ): Promise<{ items: EntradaListaEspera[]; total: number }>;

  /** Saca a la persona de la espera activa: ya tiene hora. */
  abstract marcarAsignada(pacienteId: string, centroId: string, especialidadCodigo: number): Promise<void>;
}
