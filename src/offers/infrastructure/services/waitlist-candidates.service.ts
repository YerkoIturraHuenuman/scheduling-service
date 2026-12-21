import { Injectable } from '@nestjs/common';
import { FindSlotCandidatesUseCase } from '@/waitlist/application/use-cases/find-slot-candidates.use-case';
import { OfferSlot } from '../../domain/entities/offer-slot.entity';
import { SlotCandidates } from '../../domain/entities/offer-candidate.entity';
import { CandidatesPort } from '../../domain/ports/candidates.port';

@Injectable()
export class WaitlistCandidatesService extends CandidatesPort {
  constructor(private readonly findCandidates: FindSlotCandidatesUseCase) {
    super();
  }

  async find(
    slot: OfferSlot,
    options: { excludePatientIds: string[]; limit?: number },
  ): Promise<SlotCandidates> {
    const r = await this.findCandidates.execute({
      centerId: slot.centerId,
      specialtyCode: slot.specialtyCode,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      excludePatientIds: options.excludePatientIds,
      limit: options.limit,
    });
    return {
      totalEligible: r.totalEligible,
      candidates: r.candidates.map((c) => ({
        position: c.position,
        waitlistId: c.id,
        patientId: c.patientId,
        identifierType: c.identifierType,
        priority: c.priority,
        entryDate: c.entryDate,
        reason: c.reason,
      })),
      skipped: r.skipped,
    };
  }
}
