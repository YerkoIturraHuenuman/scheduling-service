import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CandidatasRecordatorioQuery } from '../../application/dto/candidatas-recordatorio.dto';
import { ObtenerCitasARecordarUseCase } from '../../application/use-cases/obtener-citas-a-recordar.use-case';

@ApiTags('recordatorios')
@Controller('recordatorios')
export class RecordatoriosController {
  constructor(private readonly citasARecordar: ObtenerCitasARecordarUseCase) {}

  @Get('candidatas')
  @ApiOperation({ summary: 'Citas por confirmar del día, con el riesgo de inasistencia de cada persona' })
  candidatas(@Query() query: CandidatasRecordatorioQuery) {
    return this.citasARecordar.execute(query);
  }
}
