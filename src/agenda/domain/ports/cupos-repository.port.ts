import { Cupo, NuevoCupo } from '../entities/cupo.entity';

export abstract class CuposRepositoryPort {
  abstract crear(cupo: NuevoCupo, liberadoEn: Date, liberadoPor: string): Promise<Cupo>;
}
