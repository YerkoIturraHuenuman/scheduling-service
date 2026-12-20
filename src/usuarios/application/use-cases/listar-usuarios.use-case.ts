import { Injectable } from '@nestjs/common';
import { Usuario } from '../../domain/entities/usuario.entity';
import { UsuariosRepositoryPort } from '../../domain/ports/usuarios-repository.port';

@Injectable()
export class ListarUsuariosUseCase {
  constructor(private readonly usuarios: UsuariosRepositoryPort) {}
  execute(): Promise<Usuario[]> {
    return this.usuarios.listarActivos();
  }
}
