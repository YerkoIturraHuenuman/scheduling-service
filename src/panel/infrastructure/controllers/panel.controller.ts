import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HistorialOfertasQuery, PanelQuery } from '../../application/dto/panel.dto';
import { ListarHistorialOfertasUseCase } from '../../application/use-cases/listar-historial-ofertas.use-case';
import { ObtenerResumenPanelUseCase } from '../../application/use-cases/obtener-resumen-panel.use-case';

@ApiTags('panel')
@Controller('panel')
export class PanelController {
  constructor(
    private readonly obtenerResumen: ObtenerResumenPanelUseCase,
    private readonly listarHistorial: ListarHistorialOfertasUseCase,
  ) {}

  @Get('resumen')
  @ApiOperation({ summary: 'Cupos liberados y recuperados, ofertas, horas y motivos de pérdida del período' })
  resumen(@Query() query: PanelQuery) {
    return this.obtenerResumen.execute(query);
  }

  @Get('ofertas')
  @ApiOperation({ summary: 'Historial de ofertas del período (paginado)' })
  ofertas(@Query() query: HistorialOfertasQuery) {
    return this.listarHistorial.execute(query);
  }
}
