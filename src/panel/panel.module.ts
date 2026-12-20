import { Module } from '@nestjs/common';
import { ListarHistorialOfertasUseCase } from './application/use-cases/listar-historial-ofertas.use-case';
import { ObtenerResumenPanelUseCase } from './application/use-cases/obtener-resumen-panel.use-case';
import { PanelQueryPort } from './domain/ports/panel-query.port';
import { PanelController } from './infrastructure/controllers/panel.controller';
import { PanelQueryRepository } from './infrastructure/repositories/panel-query.repository';

@Module({
  controllers: [PanelController],
  providers: [
    ObtenerResumenPanelUseCase,
    ListarHistorialOfertasUseCase,
    { provide: PanelQueryPort, useClass: PanelQueryRepository },
  ],
})
export class PanelModule {}
