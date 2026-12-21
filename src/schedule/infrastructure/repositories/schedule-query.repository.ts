import { Injectable } from '@nestjs/common';
import { addDays } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { DailyAppointment } from '../../domain/entities/daily-appointment.entity';
import { SchedulePageCriteria, SchedulePageResult, ScheduleQueryPort } from '../../domain/ports/schedule-query.port';

const ROW_INCLUDE = {
  professional: { select: { name: true } },
  specialty: { select: { name: true } },
  clinicConsultation: { select: { name: true } },
  slot: { select: { id: true, status: true } },
} as const;

type AppointmentRow = {
  id: string;
  professionalId: string;
  professional: { name: string };
  room: string;
  specialtyCode: number;
  specialty: { name: string };
  consultationTypeCode: number;
  clinicConsultation: { name: string };
  patientId: string;
  identifierType: number;
  startsAt: Date;
  endsAt: Date | null;
  durationMin: number;
  status: string;
  origin: string;
  slot: { id: bigint; status: string } | null;
};

function toDailyAppointment(c: AppointmentRow, recoveredFrom: Map<string, string>): DailyAppointment {
  return {
    id: c.id,
    professionalId: c.professionalId,
    professionalName: c.professional.name,
    room: c.room,
    specialtyCode: c.specialtyCode,
    specialtyName: c.specialty.name,
    consultationTypeCode: c.consultationTypeCode,
    consultationTypeName: c.clinicConsultation.name,
    patientId: c.patientId,
    identifierType: c.identifierType,
    startsAt: c.startsAt,
    endsAt: c.endsAt!,
    durationMin: c.durationMin,
    status: c.status as DailyAppointment['status'],
    origin: c.origin as DailyAppointment['origin'],
    slotStatus: (c.slot?.status ?? null) as DailyAppointment['slotStatus'],
    slotId: c.slot ? Number(c.slot.id) : null,
    recoveredFrom: recoveredFrom.get(c.id) ?? null,
  };
}

@Injectable()
export class ScheduleQueryRepository extends ScheduleQueryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  private async recoveredFrom(rows: Array<{ id: string; origin: string }>): Promise<Map<string, string>> {
    const ids = rows.filter((r) => r.origin === 'recovered_slot').map((r) => r.id);
    if (!ids.length) return new Map();
    const slots = await this.db.client.slot.findMany({
      where: { recoveredAppointmentId: { in: ids } },
      select: { recoveredAppointmentId: true, appointment: { select: { patientId: true } } },
    });
    return new Map(slots.map((s) => [s.recoveredAppointmentId!, s.appointment.patientId]));
  }

  async dayAppointments(centerId: string, date: string, professionalId?: string): Promise<DailyAppointment[]> {
    const from = new Date(`${date}T00:00:00Z`);
    const rows = await this.db.client.appointment.findMany({
      where: { centerId, startsAt: { gte: from, lt: addDays(from, 1) }, ...(professionalId && { professionalId }) },
      include: ROW_INCLUDE,
      orderBy: [{ room: 'asc' }, { startsAt: 'asc' }, { id: 'asc' }],
    });
    const recoveredFrom = await this.recoveredFrom(rows);
    return rows.map((r) => toDailyAppointment(r, recoveredFrom));
  }

  async schedulePage(criteria: SchedulePageCriteria): Promise<SchedulePageResult> {
    const from = new Date(`${criteria.date}T00:00:00Z`);
    const dayWhere = { centerId: criteria.centerId, startsAt: { gte: from, lt: addDays(from, 1) } };
    const scopeWhere = {
      ...dayWhere,
      ...(criteria.professionalId && { professionalId: criteria.professionalId }),
    };
    const pageWhere = { ...scopeWhere, ...(criteria.status && { status: criteria.status }) };

    const [statusRows, professionalRows, groupRows] = await Promise.all([
      this.db.client.appointment.groupBy({
        by: ['status'],
        where: scopeWhere,
        _count: { _all: true },
      }),
      this.db.client.appointment.groupBy({
        by: ['professionalId'],
        where: dayWhere,
        _count: { _all: true },
      }),
      this.db.client.appointment.groupBy({
        by: ['room', 'professionalId'],
        where: pageWhere,
        orderBy: [{ room: 'asc' }, { professionalId: 'asc' }],
        skip: criteria.offset,
        take: criteria.limit + 1,
      }),
    ]);

    const hasMore = groupRows.length > criteria.limit;
    const groups = groupRows.slice(0, criteria.limit);
    const professionalIds = professionalRows.map((r) => r.professionalId);

    const [rows, professionals] = await Promise.all([
      groups.length
        ? this.db.client.appointment.findMany({
            where: {
              ...pageWhere,
              OR: groups.map((g) => ({ room: g.room, professionalId: g.professionalId })),
            },
            include: ROW_INCLUDE,
            orderBy: [{ room: 'asc' }, { professionalId: 'asc' }, { startsAt: 'asc' }, { id: 'asc' }],
          })
        : Promise.resolve([]),
      professionalIds.length
        ? this.db.client.professional.findMany({
            where: { id: { in: professionalIds } },
            select: { id: true, name: true },
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    const recoveredFrom = await this.recoveredFrom(rows);
    const byStatus: Record<string, number> = {};
    let total = 0;
    for (const row of statusRows) {
      byStatus[row.status] = row._count._all;
      total += row._count._all;
    }

    return {
      appointments: rows.map((r) => toDailyAppointment(r, recoveredFrom)),
      nextOffset: hasMore ? criteria.offset + criteria.limit : null,
      summary: { total, byStatus },
      professionals,
    };
  }
}
