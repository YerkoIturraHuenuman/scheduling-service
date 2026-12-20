import { Cupo, NuevoCupo } from '../entities/cupo.entity';

export abstract class CuposRepositoryPort {
  abstract obtenerParaActualizar(cupoId: number): Promise<Cupo | null>;
  abstract marcarRecuperado(cupoId: number, citaId: string, en: Date): Promise<void>;
  abstract crear(cupo: NuevoCupo, liberadoEn: Date, liberadoPor: string): Promise<Cupo>;
}
