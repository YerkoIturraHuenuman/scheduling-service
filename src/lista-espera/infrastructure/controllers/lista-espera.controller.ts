import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ListarListaEsperaQuery } from '../../application/dto/listar-lista-espera.dto';
import { ListarListaEsperaUseCase } from '../../application/use-cases/listar-lista-espera.use-case';

@ApiTags('lista-espera')
@Controller('lista-espera')
export class ListaEsperaController {
  constructor(private readonly listar: ListarListaEsperaUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Lista de espera paginada, en el orden de R3 (prioridad clínica y luego antigüedad)' })
  obtener(@Query() query: ListarListaEsperaQuery) {
    return this.listar.execute(query);
  }
}
