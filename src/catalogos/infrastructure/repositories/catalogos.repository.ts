import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
import { Centro } from '../../domain/entities/centro.entity';
import { Especialidad } from '../../domain/entities/especialidad.entity';
import { CatalogosRepositoryPort } from '../../domain/ports/catalogos-repository.port';

@Injectable()
export class CatalogosRepository extends CatalogosRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async listarCentros(): Promise<Centro[]> {
    const rows = await this.db.query(
      `SELECT c.id, c.nombre, c.codigo_deis, c.region_codigo, r.nombre AS region_nombre,
              c.comuna_codigo, m.nombre AS comuna_nombre
         FROM centros c
         JOIN regiones r ON r.codigo = c.region_codigo
         JOIN comunas m ON m.codigo = c.comuna_codigo
        ORDER BY c.id`,
    );
    return rows.map((r) => ({
      id: r.id,
      nombre: r.nombre,
      codigoDeis: r.codigo_deis,
      regionCodigo: r.region_codigo,
      regionNombre: r.region_nombre,
      comunaCodigo: r.comuna_codigo,
      comunaNombre: r.comuna_nombre,
    }));
  }

  async listarEspecialidades(): Promise<Especialidad[]> {
    const rows = await this.db.query(
      `SELECT e.codigo, e.nombre FROM especialidades e
        WHERE e.codigo IN (SELECT especialidad_codigo FROM profesionales)
        ORDER BY e.nombre`,
    );
    return rows.map((r) => ({ codigo: r.codigo, nombre: r.nombre }));
  }
}
