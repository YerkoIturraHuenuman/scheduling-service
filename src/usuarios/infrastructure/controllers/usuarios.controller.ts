import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ListarUsuariosUseCase } from '../../application/use-cases/listar-usuarios.use-case';

@ApiTags('usuarios')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly listarUsuarios: ListarUsuariosUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Usuarios disponibles para actuar (sin login real)' })
  listar() {
    return this.listarUsuarios.execute();
  }
}
