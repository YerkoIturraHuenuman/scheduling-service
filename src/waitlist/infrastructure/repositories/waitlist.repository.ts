import { Injectable } from '@nestjs/common';
import { toLocalDate } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import type { Waitlist as WaitlistRow, Prisma } from '@/shared/infrastructure/database/prisma/generated/client';
import { WaitlistEntry } from '../../domain/entities/waitlist-entry';
import { CandidatesCriteria, WaitlistRepositoryPort } from '../../domain/ports/waitlist-repository.port';
import { ORDER } from '../constants/waitlist.repository.constants';

const map = (r: WaitlistRow): WaitlistEntry => ({
  id: Number(r.id),
  patientId: r.patientId,
  identifierType: r.identifierType,
  specialtyCode: r.specialtyCode,
  centerId: r.centerId,
  priority: r.priority as WaitlistEntry['priority'],
  entryDate: toLocalDate(r.entryDate),
});

interface AppointmentInConflict {
  appointmentId: string;
  appointmentStartsAt: Date;
}

@Injectable()
export class WaitlistRepository extends WaitlistRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  private async conflicts(c: CandidatesCriteria): Promise<Map<string, AppointmentInConflict>> {
    const appointments = await this.db.client.appointment.findMany({
      where: { status: { not: 'cancelled' }, startsAt: { lt: c.endsAt }, endsAt: { gt: c.startsAt } },
      select: { id: true, patientId: true, startsAt: true },
      orderBy: { startsAt: 'asc' },
    });
    const byPatient = new Map<string, AppointmentInConflict>();
    for (const appointment of appointments) {
      if (!byPatient.has(appointment.patientId)) byPatient.set(appointment.patientId, { appointmentId: appointment.id, appointmentStartsAt: appointment.startsAt });
    }
    return byPatient;
  }

  private base(c: CandidatesCriteria): Prisma.WaitlistWhereInput {
    return { centerId: c.centerId, specialtyCode: c.specialtyCode, status: 'active' };
  }

  async findCandidates(criteria: CandidatesCriteria, limit: number): Promise<WaitlistEntry[]> {
    const conflicts = await this.conflicts(criteria);
    const rows = await this.db.client.waitlist.findMany({
      where: { ...this.base(criteria), patientId: { notIn: [...criteria.excludePatientIds, ...conflicts.keys()] } },
      orderBy: ORDER,
      take: limit,
    });
    return rows.map(map);
  }

  async countEligible(criteria: CandidatesCriteria): Promise<number> {
    const conflicts = await this.conflicts(criteria);
    return this.db.client.waitlist.count({
      where: { ...this.base(criteria), patientId: { notIn: [...criteria.excludePatientIds, ...conflicts.keys()] } },
    });
  }

  async findSkippedByConflict(criteria: CandidatesCriteria, limit: number) {
    const conflicts = await this.conflicts(criteria);
    if (conflicts.size === 0) return [];
    const rows = await this.db.client.waitlist.findMany({
      where: {
        ...this.base(criteria),
        patientId: { in: [...conflicts.keys()], notIn: criteria.excludePatientIds },
      },
      orderBy: ORDER,
      take: limit,
    });
    return rows.map((f) => ({ ...map(f), ...conflicts.get(f.patientId)! }));
  }

  async list(
    filter: { centerId: string; specialtyCode?: number },
    limit: number,
    offset: number,
  ): Promise<{ items: WaitlistEntry[]; total: number }> {
    const where: Prisma.WaitlistWhereInput = {
      centerId: filter.centerId,
      status: 'active',
      ...(filter.specialtyCode && { specialtyCode: filter.specialtyCode }),
    };
    const [rows, total] = await Promise.all([
      this.db.client.waitlist.findMany({
        where,
        orderBy: [{ specialtyCode: 'asc' }, ...ORDER],
        take: limit,
        skip: offset,
      }),
      this.db.client.waitlist.count({ where }),
    ]);
    return { items: rows.map(map), total };
  }

  async markAssigned(patientId: string, centerId: string, specialtyCode: number): Promise<void> {
    await this.db.client.waitlist.updateMany({
      where: { patientId, centerId, specialtyCode, status: 'active' },
      data: { status: 'assigned' },
    });
  }
}
