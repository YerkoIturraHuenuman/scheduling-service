import { Centro } from '../entities/centro.entity';
import { Especialidad } from '../entities/especialidad.entity';

export abstract class CatalogosRepositoryPort {
  abstract listarCentros(): Promise<Centro[]>;
  abstract listarEspecialidades(): Promise<Especialidad[]>;
}
