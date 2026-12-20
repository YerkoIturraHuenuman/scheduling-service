import { Module } from '@nestjs/common';
import { ListarCentrosUseCase } from './application/use-cases/listar-centros.use-case';
import { ListarEspecialidadesUseCase } from './application/use-cases/listar-especialidades.use-case';
import { CatalogosRepositoryPort } from './domain/ports/catalogos-repository.port';
import { CatalogosController } from './infrastructure/controllers/catalogos.controller';
import { CatalogosRepository } from './infrastructure/repositories/catalogos.repository';

@Module({
  controllers: [CatalogosController],
  providers: [
    ListarCentrosUseCase,
    ListarEspecialidadesUseCase,
    { provide: CatalogosRepositoryPort, useClass: CatalogosRepository },
  ],
})
export class CatalogosModule {}
