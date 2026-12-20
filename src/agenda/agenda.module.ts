import { Module } from '@nestjs/common';
import { ObtenerAgendaDelDiaUseCase } from './application/use-cases/obtener-agenda-del-dia.use-case';
import { AgendaQueryPort } from './domain/ports/agenda-query.port';
import { HistorialAsistenciaPort } from './domain/ports/historial-asistencia.port';
import { AgendaController } from './infrastructure/controllers/agenda.controller';
import { AgendaQueryRepository } from './infrastructure/repositories/agenda-query.repository';
import { HistorialAsistenciaRepository } from './infrastructure/repositories/historial-asistencia.repository';

@Module({
  controllers: [AgendaController],
  providers: [
    ObtenerAgendaDelDiaUseCase,
    { provide: AgendaQueryPort, useClass: AgendaQueryRepository },
    { provide: HistorialAsistenciaPort, useClass: HistorialAsistenciaRepository },
  ],
})
export class AgendaModule {}
