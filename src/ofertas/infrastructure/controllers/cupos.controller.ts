import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CandidatosQuery } from '../../application/dto/candidatos-cupo.dto';
import { ListarCuposQuery } from '../../application/dto/listar-cupos.query';
import { ListarCuposUseCase } from '../../application/use-cases/listar-cupos.use-case';
import { ObtenerCandidatosDeCupoUseCase } from '../../application/use-cases/obtener-candidatos-de-cupo.use-case';

@ApiTags('cupos')
@Controller('cupos')
export class CuposController {
  constructor(
    private readonly listarCupos: ListarCuposUseCase,
    private readonly obtenerCandidatos: ObtenerCandidatosDeCupoUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Cupos liberados del centro' })
  listar(@Query() query: ListarCuposQuery) {
    return this.listarCupos.execute(query);
  }

  @Get(':id/candidatos')
  @ApiOperation({ summary: 'A quién ofrecer el cupo primero y por qué (R3, R4)' })
  candidatos(@Param('id', ParseIntPipe) id: number, @Query() query: CandidatosQuery) {
    return this.obtenerCandidatos.execute(id, query.limite);
  }
}
