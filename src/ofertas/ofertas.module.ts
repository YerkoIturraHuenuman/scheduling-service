import { Module } from '@nestjs/common';
import { AgendaModule } from '@/agenda/agenda.module';
import { ListaEsperaModule } from '@/lista-espera/lista-espera.module';
import { ListarOfertasDeCupoUseCase } from './application/use-cases/listar-ofertas-de-cupo.use-case';
import { OfrecerCupoUseCase } from './application/use-cases/ofrecer-cupo.use-case';
import { RegistrarRespuestaOfertaUseCase } from './application/use-cases/registrar-respuesta-oferta.use-case';
import { ListarCuposUseCase } from './application/use-cases/listar-cupos.use-case';
import { ObtenerCandidatosDeCupoUseCase } from './application/use-cases/obtener-candidatos-de-cupo.use-case';
import { OfertasRepositoryPort } from './domain/ports/ofertas-repository.port';
import { RecuperacionCupoPort } from './domain/ports/recuperacion-cupo.port';
import { CandidatosPort } from './domain/ports/candidatos.port';
import { CuposLecturaPort } from './domain/ports/cupos-lectura.port';
import { OfertasController } from './infrastructure/controllers/ofertas.controller';
import { CuposController } from './infrastructure/controllers/cupos.controller';
import { OfertasRepository } from './infrastructure/repositories/ofertas.repository';
import { RecuperacionCupoService } from './infrastructure/services/recuperacion-cupo.service';
import { CuposLecturaRepository } from './infrastructure/repositories/cupos-lectura.repository';
import { CandidatosListaEsperaService } from './infrastructure/services/candidatos-lista-espera.service';

@Module({
  imports: [ListaEsperaModule, AgendaModule],
  controllers: [CuposController, OfertasController],
  providers: [
    ListarCuposUseCase,
    ObtenerCandidatosDeCupoUseCase,
    OfrecerCupoUseCase,
    RegistrarRespuestaOfertaUseCase,
    ListarOfertasDeCupoUseCase,
    { provide: OfertasRepositoryPort, useClass: OfertasRepository },
    { provide: RecuperacionCupoPort, useClass: RecuperacionCupoService },
    { provide: CuposLecturaPort, useClass: CuposLecturaRepository },
    { provide: CandidatosPort, useClass: CandidatosListaEsperaService },
  ],
})
export class OfertasModule {}
