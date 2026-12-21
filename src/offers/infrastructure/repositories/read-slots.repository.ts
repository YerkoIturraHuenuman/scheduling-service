import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { Prisma } from '@/shared/infrastructure/database/prisma/generated/client';
import { OfferSlot } from '../../domain/entities/offer-slot.entity';
import { ReadSlotsPort } from '../../domain/ports/read-slots.port';
import { INCLUDE } from '../constants/read-slots.repository.constants';

const map = (c: Prisma.SlotGetPayload<{ include: typeof INCLUDE }>): OfferSlot => ({
  id: Number(c.id),
  appointmentId: c.appointmentId,
  centerId: c.centerId,
  professionalId: c.professionalId,
  professionalName: c.professional.name,
  room: c.room,
  specialtyCode: c.specialtyCode,
  specialtyName: c.specialty.name,
  startsAt: c.startsAt,
  endsAt: c.endsAt,
  status: c.status as OfferSlot['status'],
  releasedAt: c.releasedAt,
  offersTotal: c._count.offers,
  pendingOffer: c.offers[0] ? { id: Number(c.offers[0].id), patientId: c.offers[0].patientId } : null,
});

@Injectable()
export class ReadSlotsRepository extends ReadSlotsPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async get(slotId: number): Promise<OfferSlot | null> {
    const row = await this.db.client.slot.findUnique({ where: { id: BigInt(slotId) }, include: INCLUDE });
    return row ? map(row) : null;
  }

  async getForUpdate(slotId: number): Promise<OfferSlot | null> {
    return this.get(slotId);
  }

  async list(filter: { centerId: string; status?: 'open' | 'recovered' }): Promise<OfferSlot[]> {
    const rows = await this.db.client.slot.findMany({
      where: { centerId: filter.centerId, ...(filter.status && { status: filter.status }) },
      include: INCLUDE,
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(map);
  }
}
