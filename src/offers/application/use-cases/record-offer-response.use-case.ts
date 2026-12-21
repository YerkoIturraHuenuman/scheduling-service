import { Injectable } from '@nestjs/common';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { UnitOfWorkPort } from '@/shared/application/ports/unit-of-work.port';
import { slotIsOfferable } from '../../domain/entities/offer-slot.entity';
import { responseEffect } from '../../domain/entities/offer.entity';
import { SlotNotAvailableError } from '../../domain/errors/slot-not-available.error';
import { OfferNotFoundError, OfferAlreadyAnsweredError } from '../../domain/errors/offer-errors';
import { ReadSlotsPort } from '../../domain/ports/read-slots.port';
import { OffersRepositoryPort } from '../../domain/ports/offers-repository.port';
import { SlotRecoveryPort } from '../../domain/ports/slot-recovery.port';
import { toSlotDto } from '../dto/slot.dto';
import { toOfferDto, RecordResponseBody, RecordedResponseDto } from '../dto/offer.dto';
import { OfferSlotUseCase } from './offer-slot.use-case';

@Injectable()
export class RecordOfferResponseUseCase {
  constructor(
    private readonly slots: ReadSlotsPort,
    private readonly offers: OffersRepositoryPort,
    private readonly recovery: SlotRecoveryPort,
    private readonly offerSlot: OfferSlotUseCase,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(offerId: number, body: RecordResponseBody, userId: string): Promise<RecordedResponseDto> {
    return this.unitOfWork.run(async () => {
      const known = await this.offers.get(offerId);
      if (!known) throw new OfferNotFoundError(offerId);

      const slot = (await this.slots.getForUpdate(known.slotId))!;
      const offer = (await this.offers.getForUpdate(offerId))!;
      if (offer.response !== 'pending') throw new OfferAlreadyAnsweredError(offer.id, offer.response);

      const now = this.clock.now();
      const effect = responseEffect(body.response);
      let createdAppointment: { id: string } | null = null;
      let nextOffer = null;

      if (effect === 'recover_slot') {
        if (!slotIsOfferable(slot, now)) {
          throw new SlotNotAvailableError(slot.id, slot.status === 'recovered' ? 'recovered' : 'expired');
        }
      }
      const recorded = await this.offers.recordResponse(offer.id, body.response, now, userId);

      if (effect === 'recover_slot') {
        const { appointmentId } = await this.recovery.recover({
          slotId: slot.id,
          patientId: offer.patientId,
          identifierType: offer.identifierType,
          centerId: slot.centerId,
          specialtyCode: slot.specialtyCode,
        });
        createdAppointment = { id: appointmentId };
      } else if (slotIsOfferable(slot, now)) {
        nextOffer = await this.offerSlot.offerToNext(slot, userId, now);
      }

      const currentSlot = (await this.slots.get(slot.id))!;
      return {
        offer: toOfferDto(recorded),
        nextOffer: nextOffer && toOfferDto(nextOffer),
        noMoreCandidates: effect === 'pass_to_next' && !nextOffer,
        createdAppointment,
        slot: toSlotDto(currentSlot, now),
      };
    });
  }
}
