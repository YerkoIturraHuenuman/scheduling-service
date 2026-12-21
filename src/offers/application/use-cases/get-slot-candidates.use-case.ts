import { Injectable } from '@nestjs/common';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { slotIsOfferable } from '../../domain/entities/offer-slot.entity';
import { SlotNotAvailableError } from '../../domain/errors/slot-not-available.error';
import { SlotNotFoundError } from '../../domain/errors/slot-not-found.error';
import { CandidatesPort } from '../../domain/ports/candidates.port';
import { ReadSlotsPort } from '../../domain/ports/read-slots.port';
import { SlotCandidatesDto } from '../dto/slot-candidates.dto';
import { toSlotDto } from '../dto/slot.dto';

@Injectable()
export class GetSlotCandidatesUseCase {
  constructor(
    private readonly slots: ReadSlotsPort,
    private readonly candidates: CandidatesPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(slotId: number, limit?: number): Promise<SlotCandidatesDto> {
    const slot = await this.slots.get(slotId);
    if (!slot) throw new SlotNotFoundError(slotId);

    const now = this.clock.now();
    if (!slotIsOfferable(slot, now)) {
      throw new SlotNotAvailableError(slot.id, slot.status === 'recovered' ? 'recovered' : 'expired');
    }

    const result = await this.candidates.find(slot, { excludePatientIds: [], limit });
    return { slot: toSlotDto(slot, now), ...result };
  }
}
