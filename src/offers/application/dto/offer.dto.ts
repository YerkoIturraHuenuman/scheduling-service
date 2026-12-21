import { IsIn } from 'class-validator';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { Offer, OfferResponse, RecordableResponse } from '../../domain/entities/offer.entity';
import { RECORDABLE_RESPONSES } from '../../domain/constants/offer.entity.constants';
import { SlotDto } from './slot.dto';

export class RecordResponseBody {
  @IsIn(RECORDABLE_RESPONSES as unknown as string[], {
    message: `respuesta debe ser una de: ${RECORDABLE_RESPONSES.join(', ')}`,
  })
  response: RecordableResponse;
}

export interface OfferDto {
  id: number;
  slotId: number;
  order: number;
  patientId: string;
  reason: string;
  response: OfferResponse;
  offeredAt: string;
  offeredBy: string;
  answeredAt: string | null;
  answeredBy: string | null;
}

export function toOfferDto(o: Offer): OfferDto {
  return {
    id: o.id,
    slotId: o.slotId,
    order: o.order,
    patientId: o.patientId,
    reason: o.reason,
    response: o.response,
    offeredAt: toLocalIso(o.offeredAt),
    offeredBy: o.offeredBy,
    answeredAt: o.answeredAt && toLocalIso(o.answeredAt),
    answeredBy: o.answeredBy,
  };
}

export interface RecordedResponseDto {
  offer: OfferDto;
  nextOffer: OfferDto | null;
  noMoreCandidates: boolean;
  createdAppointment: { id: string } | null;
  slot: SlotDto;
}
