import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { Centro } from '../../domain/entities/centro.entity';
import { Especialidad } from '../../domain/entities/especialidad.entity';
import { CatalogosRepositoryPort } from '../../domain/ports/catalogos-repository.port';

@Injectable()
export class CatalogosRepository extends CatalogosRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async listarCentros(): Promise<Centro[]> {
    const filas = await this.db.client.centro.findMany({
      include: { region: true, comuna: true },
      orderBy: { id: 'asc' },
    });
    return filas.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      codigoDeis: c.codigoDeis,
      regionCodigo: c.regionCodigo,
      regionNombre: c.region.nombre,
      comunaCodigo: c.comunaCodigo,
      comunaNombre: c.comuna.nombre,
    }));
  }

  async listarEspecialidades(): Promise<Especialidad[]> {
    // Solo las especialidades que algún profesional atiende
    const filas = await this.db.client.especialidad.findMany({
      where: { profesionales: { some: {} } },
      orderBy: { nombre: 'asc' },
    });
    return filas.map((e) => ({ codigo: e.codigo, nombre: e.nombre }));
  }
}
