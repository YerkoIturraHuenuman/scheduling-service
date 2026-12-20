import { CupoParaOferta } from '../entities/cupo-para-oferta.entity';

export abstract class CuposLecturaPort {
  abstract obtener(cupoId: number): Promise<CupoParaOferta | null>;
  /** Bloquea el cupo hasta terminar la transacción: serializa ofertas y respuestas del mismo cupo. */
  abstract obtenerParaActualizar(cupoId: number): Promise<CupoParaOferta | null>;
  abstract listar(filtro: { centroId: string; estado?: 'abierto' | 'recuperado' }): Promise<CupoParaOferta[]>;
}
