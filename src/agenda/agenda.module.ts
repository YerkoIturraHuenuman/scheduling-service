import { Module } from '@nestjs/common';
import { CambiarEstadoCitaUseCase } from './application/use-cases/cambiar-estado-cita.use-case';
import { ObtenerCitasARecordarUseCase } from './application/use-cases/obtener-citas-a-recordar.use-case';
import { RecuperarCupoUseCase } from './application/use-cases/recuperar-cupo.use-case';
import { ObtenerAgendaDelDiaUseCase } from './application/use-cases/obtener-agenda-del-dia.use-case';
import { AgendaQueryPort } from './domain/ports/agenda-query.port';
import { CitasRepositoryPort } from './domain/ports/citas-repository.port';
import { CuposRepositoryPort } from './domain/ports/cupos-repository.port';
import { HistorialAsistenciaPort } from './domain/ports/historial-asistencia.port';
import { AgendaController } from './infrastructure/controllers/agenda.controller';
import { RecordatoriosController } from './infrastructure/controllers/recordatorios.controller';
import { CitasController } from './infrastructure/controllers/citas.controller';
import { CitasRepository } from './infrastructure/repositories/citas.repository';
import { CuposRepository } from './infrastructure/repositories/cupos.repository';
import { AgendaQueryRepository } from './infrastructure/repositories/agenda-query.repository';
import { HistorialAsistenciaRepository } from './infrastructure/repositories/historial-asistencia.repository';

@Module({
  controllers: [AgendaController, CitasController, RecordatoriosController],
  providers: [
    ObtenerAgendaDelDiaUseCase,
    CambiarEstadoCitaUseCase,
    RecuperarCupoUseCase,
    ObtenerCitasARecordarUseCase,
    { provide: CitasRepositoryPort, useClass: CitasRepository },
    { provide: CuposRepositoryPort, useClass: CuposRepository },
    { provide: AgendaQueryPort, useClass: AgendaQueryRepository },
    { provide: HistorialAsistenciaPort, useClass: HistorialAsistenciaRepository },
  ],
  exports: [RecuperarCupoUseCase],
})
export class AgendaModule {}
