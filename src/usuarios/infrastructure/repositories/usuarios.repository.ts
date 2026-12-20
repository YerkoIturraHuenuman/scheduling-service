import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
import { Usuario } from '../../domain/entities/usuario.entity';
import { UsuariosRepositoryPort } from '../../domain/ports/usuarios-repository.port';

@Injectable()
export class UsuariosRepository extends UsuariosRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async listarActivos(): Promise<Usuario[]> {
    const rows = await this.db.query(
      `SELECT id, nombre, rol, centro_id FROM usuarios WHERE activo ORDER BY rol DESC, nombre`,
    );
    return rows.map((r) => ({ id: r.id, nombre: r.nombre, rol: r.rol, centroId: r.centro_id }));
  }
}
