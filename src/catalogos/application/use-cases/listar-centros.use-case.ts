import { Injectable } from '@nestjs/common';
import { Centro } from '../../domain/entities/centro.entity';
import { CatalogosRepositoryPort } from '../../domain/ports/catalogos-repository.port';

@Injectable()
export class ListarCentrosUseCase {
  constructor(private readonly catalogos: CatalogosRepositoryPort) {}
  execute(): Promise<Centro[]> {
    return this.catalogos.listarCentros();
  }
}
