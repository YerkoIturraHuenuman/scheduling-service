import { OfferSlot } from '../entities/offer-slot.entity';
import { SlotCandidates } from '../entities/offer-candidate.entity';

export abstract class CandidatesPort {
  abstract find(slot: OfferSlot, options: { excludePatientIds: string[]; limit?: number }): Promise<SlotCandidates>;
}
