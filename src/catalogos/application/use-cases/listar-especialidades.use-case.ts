import { Injectable } from '@nestjs/common';
import { Especialidad } from '../../domain/entities/especialidad.entity';
import { CatalogosRepositoryPort } from '../../domain/ports/catalogos-repository.port';

@Injectable()
export class ListarEspecialidadesUseCase {
  constructor(private readonly catalogos: CatalogosRepositoryPort) {}
  /** Solo las especialidades que usa algún profesional o lista de espera del sistema. */
  execute(): Promise<Especialidad[]> {
    return this.catalogos.listarEspecialidades();
  }
}
