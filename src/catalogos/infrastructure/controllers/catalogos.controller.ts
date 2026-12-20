import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ObtenerAhoraUseCase } from '../../application/use-cases/obtener-ahora.use-case';
import { ListarCentrosUseCase } from '../../application/use-cases/listar-centros.use-case';
import { ListarEspecialidadesUseCase } from '../../application/use-cases/listar-especialidades.use-case';

@ApiTags('catalogos')
@Controller('catalogos')
export class CatalogosController {
  constructor(
    private readonly listarCentros: ListarCentrosUseCase,
    private readonly listarEspecialidades: ListarEspecialidadesUseCase,
    private readonly obtenerAhora: ObtenerAhoraUseCase,
  ) {}

  @Get('centros')
  @ApiOperation({ summary: 'Centros con región y comuna (códigos y valores N°231)' })
  centros() {
    return this.listarCentros.execute();
  }

  @Get('especialidades')
  @ApiOperation({ summary: 'Especialidades con su código oficial N°231' })
  especialidades() {
    return this.listarEspecialidades.execute();
  }

  @Get('ahora')
  @ApiOperation({ summary: 'Hora actual del centro según el servidor (reloj de referencia)' })
  ahora() {
    return this.obtenerAhora.execute();
  }
}
