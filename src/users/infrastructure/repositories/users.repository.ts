import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { User } from '../../domain/entities/user.entity';
import { UsersRepositoryPort } from '../../domain/ports/users-repository.port';

@Injectable()
export class UsersRepository extends UsersRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async listActive(): Promise<User[]> {
    const rows = await this.db.client.user.findMany({
      where: { active: true },
      include: { role: true },
      orderBy: [{ roleId: 'asc' }, { name: 'asc' }],
    });
    return rows.map((u) => ({ id: u.id, name: u.name, role: u.role.name as User['role'], centerId: u.centerId }));
  }

  async listCredentials(): Promise<{ user: User; accessCodeHash: string | null }[]> {
    const rows = await this.db.client.user.findMany({ where: { active: true }, include: { role: true } });
    return rows.map((row) => ({
      user: { id: row.id, name: row.name, role: row.role.name as User['role'], centerId: row.centerId },
      accessCodeHash: row.accessCodeHash,
    }));
  }

  async findCredentials(id: string): Promise<{ user: User; accessCodeHash: string | null } | null> {
    const row = await this.db.client.user.findFirst({ where: { id, active: true }, include: { role: true } });
    if (!row) return null;
    return {
      user: { id: row.id, name: row.name, role: row.role.name as User['role'], centerId: row.centerId },
      accessCodeHash: row.accessCodeHash,
    };
  }
}
