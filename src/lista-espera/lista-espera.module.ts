import { Module } from '@nestjs/common';
import { BuscarCandidatosParaCupoUseCase } from './application/use-cases/buscar-candidatos-para-cupo.use-case';
import { ListarListaEsperaUseCase } from './application/use-cases/listar-lista-espera.use-case';
import { ListaEsperaRepositoryPort } from './domain/ports/lista-espera-repository.port';
import { ListaEsperaController } from './infrastructure/controllers/lista-espera.controller';
import { ListaEsperaRepository } from './infrastructure/repositories/lista-espera.repository';

@Module({
  controllers: [ListaEsperaController],
  providers: [
    BuscarCandidatosParaCupoUseCase,
    ListarListaEsperaUseCase,
    { provide: ListaEsperaRepositoryPort, useClass: ListaEsperaRepository },
  ],
  // API pública del módulo: otros módulos piden candidatos sin conocer su base de datos
  exports: [BuscarCandidatosParaCupoUseCase],
})
export class ListaEsperaModule {}
