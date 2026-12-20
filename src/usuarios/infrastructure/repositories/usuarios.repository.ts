import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { Usuario } from '../../domain/entities/usuario.entity';
import { UsuariosRepositoryPort } from '../../domain/ports/usuarios-repository.port';

@Injectable()
export class UsuariosRepository extends UsuariosRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async listarActivos(): Promise<Usuario[]> {
    const filas = await this.db.client.usuario.findMany({
      where: { activo: true },
      orderBy: [{ rol: 'desc' }, { nombre: 'asc' }],
    });
    return filas.map((u) => ({ id: u.id, nombre: u.nombre, rol: u.rol as Usuario['rol'], centroId: u.centroId }));
  }
}
