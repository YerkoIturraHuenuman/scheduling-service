import { Injectable } from '@nestjs/common';
import { addDays } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import type { Prisma } from '@/shared/infrastructure/database/prisma/generated/client';
import { classifyLostReason, LostAppointment, LostReason, OfferHistory, ratio, DashboardSummary } from '../../domain/entities/dashboard-summary.entity';
import { REASON_LABEL } from '../../domain/constants/dashboard-summary.entity.constants';
import { DashboardFilter, DashboardQueryPort } from '../../domain/ports/dashboard-query.port';

const hours = (minutes: number): number => Math.round((minutes / 60) * 10) / 10;

const lostReasonFilter = (reason: LostReason): Prisma.AppointmentWhereInput => {
  switch (reason) {
    case 'no_show':
      return { status: 'no_show' };
    case 'recovered_slot':
      return { status: 'cancelled', slot: { is: { status: 'recovered' } } };
    case 'released_slot_not_recovered':
      return { status: 'cancelled', slot: { is: { status: { not: 'recovered' } } } };
    case 'late_cancellation':
      return { status: 'cancelled', slot: { is: null }, transitions: { some: { to: 'cancelled' } } };
    case 'cancelled_no_notice_data':
      return { status: 'cancelled', slot: { is: null }, transitions: { none: { to: 'cancelled' } } };
  }
};

const inPeriod = (f: DashboardFilter): Prisma.DateTimeFilter => {
  const from = new Date(`${f.from}T00:00:00Z`);
  return { gte: from, lt: addDays(new Date(`${f.to}T00:00:00Z`), 1) };
};

@Injectable()
export class DashboardQueryRepository extends DashboardQueryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async summary(f: DashboardFilter, now: Date): Promise<DashboardSummary> {
    const c = this.db.client;
    const period = inPeriod(f);
    const periodSlots: Prisma.SlotWhereInput = { centerId: f.centerId, startsAt: period };
    const expiredOpen: Prisma.SlotWhereInput = { ...periodSlots, status: 'open', startsAt: { ...period, lte: now } };

    const [released, recoveredSlots, inManagement, lost, lostNoOffers, offersByResponse, minutesByOrigin, lostByAppointment] =
      await Promise.all([
        c.slot.count({ where: periodSlots }),
        c.slot.count({ where: { ...periodSlots, status: 'recovered' } }),
        c.slot.count({ where: { ...periodSlots, status: 'open', startsAt: { ...period, gt: now } } }),
        c.slot.count({ where: expiredOpen }),
        c.slot.count({ where: { ...expiredOpen, offers: { none: {} } } }),
        c.offer.groupBy({ by: ['response'], where: { slot: periodSlots }, _count: { _all: true } }),
        c.appointment.groupBy({
          by: ['origin', 'status'],
          where: { centerId: f.centerId, startsAt: period },
          _sum: { durationMin: true },
        }),
        c.appointment.findMany({
          where: { centerId: f.centerId, origin: 'schedule', status: { in: ['cancelled', 'no_show'] }, startsAt: period },
          select: {
            status: true,
            durationMin: true,
            slot: { select: { status: true } },
            transitions: { where: { to: 'cancelled' }, select: { id: true }, take: 1 },
          },
        }),
      ]);

    const offers = (response: string) => offersByResponse.find((o) => o.response === response)?._count._all ?? 0;
    const offersTotal = offersByResponse.reduce((n, o) => n + o._count._all, 0);
    const pending = offers('pending');
    const accepted = offers('accepted');

    const minutes = (origin: string, statuses?: string[]) =>
      minutesByOrigin
        .filter((m) => m.origin === origin && (!statuses || statuses.includes(m.status)))
        .reduce((n, m) => n + (m._sum.durationMin ?? 0), 0);
    const scheduled = minutes('schedule');
    const lostMin = minutes('schedule', ['cancelled', 'no_show']);
    const recoveredMin = minutesByOrigin
      .filter((m) => m.origin === 'recovered_slot' && m.status !== 'cancelled')
      .reduce((n, m) => n + (m._sum.durationMin ?? 0), 0);

    const reasons = new Map<LostReason, { appointments: number; minutes: number }>();
    for (const appointment of lostByAppointment) {
      const reason = classifyLostReason({
        status: appointment.status,
        hasSlot: Boolean(appointment.slot),
        slotStatus: appointment.slot?.status ?? null,
        hasCancelTransition: appointment.transitions.length > 0,
      });
      const accumulated = reasons.get(reason) ?? { appointments: 0, minutes: 0 };
      reasons.set(reason, { appointments: accumulated.appointments + 1, minutes: accumulated.minutes + appointment.durationMin });
    }

    const net = Math.max(lostMin - recoveredMin, 0);
    return {
      slots: {
        released,
        recovered: recoveredSlots,
        inManagement,
        lost,
        lostNoOffers,
        recoveryRate: ratio(recoveredSlots, released),
      },
      offers: {
        total: offersTotal,
        accepted,
        rejected: offers('rejected'),
        unanswered: offers('no_answer'),
        pending,
        acceptanceRate: ratio(accepted, offersTotal - pending),
      },
      hours: {
        scheduled: hours(scheduled),
        lost: hours(lostMin),
        recovered: hours(recoveredMin),
        netLost: hours(net),
        lostPercentage: ratio(lostMin, scheduled),
        netLostPercentage: ratio(net, scheduled),
      },
      lostByReason: [...reasons.entries()]
        .sort((a, b) => b[1].minutes - a[1].minutes)
        .map(([reason, v]) => ({ reason, label: REASON_LABEL[reason], appointments: v.appointments, hours: hours(v.minutes) })),
    };
  }

  async lostAppointments(
    f: DashboardFilter & { search?: string },
    reason: LostReason,
    limit: number,
    offset: number,
  ): Promise<{ items: LostAppointment[]; total: number }> {
    const search = f.search?.trim();
    const contains = (value: string) => ({ contains: value, mode: 'insensitive' as const });
    const where: Prisma.AppointmentWhereInput = {
      centerId: f.centerId,
      origin: 'schedule',
      startsAt: inPeriod(f),
      ...lostReasonFilter(reason),
      ...(search && {
        OR: [
          { id: contains(search) },
          { patientId: contains(search) },
          { room: contains(search) },
          { specialty: { name: contains(search) } },
          { professional: { name: contains(search) } },
        ],
      }),
    };
    const [rows, total] = await Promise.all([
      this.db.client.appointment.findMany({
        where,
        include: {
          professional: { select: { name: true } },
          specialty: { select: { name: true } },
          slot: { select: { offers: { where: { response: 'accepted' }, select: { patientId: true }, take: 1 } } },
        },
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        take: limit,
        skip: offset,
      }),
      this.db.client.appointment.count({ where }),
    ]);
    return {
      total,
      items: rows.map((a) => ({
        id: a.id,
        patientId: a.patientId,
        startsAt: a.startsAt,
        durationMin: a.durationMin,
        specialty: a.specialty.name,
        professional: a.professional.name,
        room: a.room,
        status: a.status,
        recoveredBy: a.slot?.offers[0]?.patientId ?? null,
      })),
    };
  }

  async offersHistory(
    f: DashboardFilter & { response?: string; search?: string },
    limit: number,
    offset: number,
  ): Promise<{ items: OfferHistory[]; total: number }> {
    const search = f.search?.trim();
    const contains = (value: string) => ({ contains: value, mode: 'insensitive' as const });
    const where: Prisma.OfferWhereInput = {
      slot: { centerId: f.centerId, startsAt: inPeriod(f) },
      ...(f.response && { response: f.response }),
      ...(search && {
        OR: [
          { patientId: contains(search) },
          { slot: { room: contains(search) } },
          { slot: { specialty: { name: contains(search) } } },
          { slot: { professional: { name: contains(search) } } },
          { offeredByUser: { name: contains(search) } },
        ],
      }),
    };
    const [rows, total] = await Promise.all([
      this.db.client.offer.findMany({
        where,
        include: {
          slot: { include: { professional: { select: { name: true } }, specialty: { select: { name: true } } } },
          offeredByUser: { select: { name: true } },
          answeredByUser: { select: { name: true } },
        },
        orderBy: [{ offeredAt: 'desc' }, { id: 'desc' }],
        take: limit,
        skip: offset,
      }),
      this.db.client.offer.count({ where }),
    ]);

    return {
      total,
      items: rows.map((o) => ({
        id: Number(o.id),
        slotId: Number(o.slotId),
        order: o.order,
        patientId: o.patientId,
        response: o.response as OfferHistory['response'],
        reason: o.reason,
        offeredAt: o.offeredAt,
        offeredBy: { id: o.offeredBy, name: o.offeredByUser.name },
        answeredAt: o.answeredAt,
        answeredBy: o.answeredBy ? { id: o.answeredBy, name: o.answeredByUser!.name } : null,
        slot: {
          startsAt: o.slot.startsAt,
          room: o.slot.room,
          professional: o.slot.professional.name,
          specialty: o.slot.specialty.name,
        },
      })),
    };
  }
}
