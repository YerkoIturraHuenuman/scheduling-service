import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AgendaDelDiaDto } from '../../application/dto/agenda-del-dia.dto';
import { ObtenerAgendaQuery } from '../../application/dto/obtener-agenda.query';
import { ObtenerAgendaDelDiaUseCase } from '../../application/use-cases/obtener-agenda-del-dia.use-case';

@ApiTags('agenda')
@Controller('agenda')
export class AgendaController {
  constructor(private readonly obtenerAgenda: ObtenerAgendaDelDiaUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Agenda del día por profesional y box, con estado de cada cita y marca de riesgo (R7)' })
  obtener(@Query() query: ObtenerAgendaQuery): Promise<AgendaDelDiaDto> {
    return this.obtenerAgenda.execute(query);
  }
}
