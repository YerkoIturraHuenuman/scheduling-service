import { Body, Controller, HttpCode, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RegistrarRespuestaBody, RespuestaRegistradaDto } from '../../application/dto/oferta.dto';
import { RegistrarRespuestaOfertaUseCase } from '../../application/use-cases/registrar-respuesta-oferta.use-case';

@ApiTags('ofertas')
@Controller('ofertas')
export class OfertasController {
  constructor(private readonly registrarRespuesta: RegistrarRespuestaOfertaUseCase) {}

  @Post(':id/respuesta')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Registra si aceptó, rechazó o no contestó. Si no aceptó, el cupo pasa a la siguiente persona (R5).',
  })
  responder(@Param('id', ParseIntPipe) id: number, @Body() body: RegistrarRespuestaBody): Promise<RespuestaRegistradaDto> {
    return this.registrarRespuesta.execute(id, body);
  }
}
