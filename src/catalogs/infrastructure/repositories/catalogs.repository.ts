import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { Center } from '../../domain/entities/center.entity';
import { Specialty } from '../../domain/entities/specialty.entity';
import { CatalogsRepositoryPort } from '../../domain/ports/catalogs-repository.port';

@Injectable()
export class CatalogsRepository extends CatalogsRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async listCenters(): Promise<Center[]> {
    const rows = await this.db.client.center.findMany({
      include: { region: true, commune: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      deisCode: c.deisCode,
      regionCode: c.regionCode,
      regionName: c.region.name,
      communeCode: c.communeCode,
      communeName: c.commune.name,
    }));
  }

  async listSpecialties(): Promise<Specialty[]> {
    const rows = await this.db.client.specialty.findMany({
      where: { professionals: { some: {} } },
      orderBy: { name: 'asc' },
    });
    return rows.map((e) => ({ code: e.code, name: e.name }));
  }
}
