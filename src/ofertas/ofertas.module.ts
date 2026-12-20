import { Module } from '@nestjs/common';
import { ListaEsperaModule } from '@/lista-espera/lista-espera.module';
import { ListarCuposUseCase } from './application/use-cases/listar-cupos.use-case';
import { ObtenerCandidatosDeCupoUseCase } from './application/use-cases/obtener-candidatos-de-cupo.use-case';
import { CandidatosPort } from './domain/ports/candidatos.port';
import { CuposLecturaPort } from './domain/ports/cupos-lectura.port';
import { CuposController } from './infrastructure/controllers/cupos.controller';
import { CuposLecturaRepository } from './infrastructure/repositories/cupos-lectura.repository';
import { CandidatosListaEsperaService } from './infrastructure/services/candidatos-lista-espera.service';

@Module({
  imports: [ListaEsperaModule],
  controllers: [CuposController],
  providers: [
    ListarCuposUseCase,
    ObtenerCandidatosDeCupoUseCase,
    { provide: CuposLecturaPort, useClass: CuposLecturaRepository },
    { provide: CandidatosPort, useClass: CandidatosListaEsperaService },
  ],
})
export class OfertasModule {}
