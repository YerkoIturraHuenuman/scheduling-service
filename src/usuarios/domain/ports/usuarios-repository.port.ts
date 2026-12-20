import { Usuario } from '../entities/usuario.entity';

export abstract class UsuariosRepositoryPort {
  abstract listarActivos(): Promise<Usuario[]>;
}
