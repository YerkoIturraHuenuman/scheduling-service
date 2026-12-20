import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CandidatosQuery } from '../../application/dto/candidatos-cupo.dto';
import { ListarCuposQuery } from '../../application/dto/listar-cupos.query';
import { OfrecerCupoBody } from '../../application/dto/oferta.dto';
import { ListarOfertasDeCupoUseCase } from '../../application/use-cases/listar-ofertas-de-cupo.use-case';
import { OfrecerCupoUseCase } from '../../application/use-cases/ofrecer-cupo.use-case';
import { ListarCuposUseCase } from '../../application/use-cases/listar-cupos.use-case';
import { ObtenerCandidatosDeCupoUseCase } from '../../application/use-cases/obtener-candidatos-de-cupo.use-case';

@ApiTags('cupos')
@Controller('cupos')
export class CuposController {
  constructor(
    private readonly listarCupos: ListarCuposUseCase,
    private readonly obtenerCandidatos: ObtenerCandidatosDeCupoUseCase,
    private readonly ofrecerCupo: OfrecerCupoUseCase,
    private readonly listarOfertas: ListarOfertasDeCupoUseCase,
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

  @Post(':id/ofertas')
  @ApiOperation({ summary: 'Ofrece el cupo a la primera persona elegible que aún no lo ha recibido' })
  ofrecer(@Param('id', ParseIntPipe) id: number, @Body() body: OfrecerCupoBody) {
    return this.ofrecerCupo.execute(id, body);
  }

  @Get(':id/ofertas')
  @ApiOperation({ summary: 'Historial de ofertas del cupo: a quién, cuándo y qué respondió' })
  ofertas(@Param('id', ParseIntPipe) id: number) {
    return this.listarOfertas.execute(id);
  }
}
