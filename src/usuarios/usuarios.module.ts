import { Module } from '@nestjs/common';
import { ListarUsuariosUseCase } from './application/use-cases/listar-usuarios.use-case';
import { UsuariosRepositoryPort } from './domain/ports/usuarios-repository.port';
import { UsuariosController } from './infrastructure/controllers/usuarios.controller';
import { UsuariosRepository } from './infrastructure/repositories/usuarios.repository';

@Module({
  controllers: [UsuariosController],
  providers: [ListarUsuariosUseCase, { provide: UsuariosRepositoryPort, useClass: UsuariosRepository }],
})
export class UsuariosModule {}
