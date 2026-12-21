import { Injectable } from '@nestjs/common';
import { Center } from '../../domain/entities/center.entity';
import { CatalogsRepositoryPort } from '../../domain/ports/catalogs-repository.port';

@Injectable()
export class ListCentersUseCase {
  constructor(private readonly catalogs: CatalogsRepositoryPort) {}
  execute(): Promise<Center[]> {
    return this.catalogs.listCenters();
  }
}
