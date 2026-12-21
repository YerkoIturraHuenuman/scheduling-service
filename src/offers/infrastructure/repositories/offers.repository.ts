import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { Prisma } from '@/shared/infrastructure/database/prisma/generated/client';
import { NewOffer, Offer, RecordableResponse } from '../../domain/entities/offer.entity';
import { OffersRepositoryPort } from '../../domain/ports/offers-repository.port';
import { INCLUDE } from '../constants/offers.repository.constants';

const map = (o: Prisma.OfferGetPayload<{ include: typeof INCLUDE }>): Offer => ({
  id: Number(o.id),
  slotId: Number(o.slotId),
  patientId: o.patientId,
  identifierType: o.waitlist.identifierType,
  waitlistId: Number(o.waitlistId),
  order: o.order,
  reason: o.reason,
  response: o.response as Offer['response'],
  offeredAt: o.offeredAt,
  offeredBy: o.offeredBy,
  answeredAt: o.answeredAt,
  answeredBy: o.answeredBy,
});

@Injectable()
export class OffersRepository extends OffersRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async create(offer: NewOffer, offeredAt: Date, offeredBy: string): Promise<Offer> {
    const created = await this.db.client.offer.create({
      data: {
        slotId: BigInt(offer.slotId),
        patientId: offer.patientId,
        waitlistId: BigInt(offer.waitlistId),
        order: offer.order,
        reason: offer.reason,
        offeredAt,
        offeredBy,
      },
      include: INCLUDE,
    });
    return map(created);
  }

  async get(offerId: number): Promise<Offer | null> {
    const row = await this.db.client.offer.findUnique({ where: { id: BigInt(offerId) }, include: INCLUDE });
    return row ? map(row) : null;
  }

  async getForUpdate(offerId: number): Promise<Offer | null> {
    return this.get(offerId);
  }

  async recordResponse(offerId: number, response: RecordableResponse, at: Date, por: string): Promise<Offer> {
    await this.db.client.offer.updateMany({
      where: { id: BigInt(offerId), response: 'pending' },
      data: { response, answeredAt: at, answeredBy: por },
    });
    return (await this.get(offerId))!;
  }

  async listBySlot(slotId: number): Promise<Offer[]> {
    const rows = await this.db.client.offer.findMany({
      where: { slotId: BigInt(slotId) },
      include: INCLUDE,
      orderBy: { order: 'asc' },
    });
    return rows.map(map);
  }

  async getPendingBySlot(slotId: number): Promise<Offer | null> {
    const row = await this.db.client.offer.findFirst({
      where: { slotId: BigInt(slotId), response: 'pending' },
      include: INCLUDE,
    });
    return row ? map(row) : null;
  }

  async patientsAlreadyOffered(slotId: number): Promise<string[]> {
    const rows = await this.db.client.offer.findMany({ where: { slotId: BigInt(slotId) }, select: { patientId: true } });
    return rows.map((f) => f.patientId);
  }

  async nextOrder(slotId: number): Promise<number> {
    const { _max } = await this.db.client.offer.aggregate({ where: { slotId: BigInt(slotId) }, _max: { order: true } });
    return (_max.order ?? 0) + 1;
  }
}
