import { OfferSlot } from '../entities/offer-slot.entity';

export abstract class ReadSlotsPort {
  abstract get(slotId: number): Promise<OfferSlot | null>;
  abstract getForUpdate(slotId: number): Promise<OfferSlot | null>;
  abstract list(filter: { centerId: string; status?: 'open' | 'recovered' }): Promise<OfferSlot[]>;
}
