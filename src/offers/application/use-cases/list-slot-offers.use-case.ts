import { Injectable } from '@nestjs/common';
import { SlotNotFoundError } from '../../domain/errors/slot-not-found.error';
import { ReadSlotsPort } from '../../domain/ports/read-slots.port';
import { OffersRepositoryPort } from '../../domain/ports/offers-repository.port';
import { toOfferDto, OfferDto } from '../dto/offer.dto';

@Injectable()
export class ListSlotOffersUseCase {
  constructor(
    private readonly slots: ReadSlotsPort,
    private readonly offers: OffersRepositoryPort,
  ) {}

  async execute(slotId: number): Promise<OfferDto[]> {
    if (!(await this.slots.get(slotId))) throw new SlotNotFoundError(slotId);
    return (await this.offers.listBySlot(slotId)).map(toOfferDto);
  }
}
