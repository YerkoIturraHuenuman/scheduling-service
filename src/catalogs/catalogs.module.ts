import { Module } from '@nestjs/common';
import { GetNowUseCase } from './application/use-cases/get-now.use-case';
import { ListCentersUseCase } from './application/use-cases/list-centers.use-case';
import { ListSpecialtiesUseCase } from './application/use-cases/list-specialties.use-case';
import { CatalogsRepositoryPort } from './domain/ports/catalogs-repository.port';
import { CatalogsController } from './infrastructure/controllers/catalogs.controller';
import { CatalogsRepository } from './infrastructure/repositories/catalogs.repository';

@Module({
  controllers: [CatalogsController],
  providers: [
    ListCentersUseCase,
    ListSpecialtiesUseCase,
    GetNowUseCase,
    { provide: CatalogsRepositoryPort, useClass: CatalogsRepository },
  ],
})
export class CatalogsModule {}
