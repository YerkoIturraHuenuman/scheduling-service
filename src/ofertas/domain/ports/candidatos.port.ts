import { CupoParaOferta } from '../entities/cupo-para-oferta.entity';
import { CandidatosDeCupo } from '../entities/candidato-oferta.entity';

export abstract class CandidatosPort {
  /** Quiénes pueden recibir este cupo, en orden (R3) y cumpliendo R4. */
  abstract buscar(cupo: CupoParaOferta, opciones: { excluirPacienteIds: string[]; limite?: number }): Promise<CandidatosDeCupo>;
}
