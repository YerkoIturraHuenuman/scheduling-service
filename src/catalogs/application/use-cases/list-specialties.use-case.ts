import { Injectable } from '@nestjs/common';
import { Specialty } from '../../domain/entities/specialty.entity';
import { CatalogsRepositoryPort } from '../../domain/ports/catalogs-repository.port';

@Injectable()
export class ListSpecialtiesUseCase {
  constructor(private readonly catalogs: CatalogsRepositoryPort) {}
  execute(): Promise<Specialty[]> {
    return this.catalogs.listSpecialties();
  }
}
