import { OfferSlot, slotIsOfferable } from '../../domain/entities/offer-slot.entity';
import { toLocalIso } from '@/shared/application/dto/local-time';

export interface SlotDto {
  id: number;
  appointmentId: string;
  centerId: string;
  professional: { id: string; name: string };
  room: string;
  specialty: { code: number; name: string };
  startsAt: string;
  endsAt: string;
  status: 'open' | 'recovered';
  active: boolean;
  releasedAt: string;
  offers: { total: number; pending: { id: number; patientId: string } | null };
}

export function toSlotDto(c: OfferSlot, now: Date): SlotDto {
  return {
    id: c.id,
    appointmentId: c.appointmentId,
    centerId: c.centerId,
    professional: { id: c.professionalId, name: c.professionalName },
    room: c.room,
    specialty: { code: c.specialtyCode, name: c.specialtyName },
    startsAt: toLocalIso(c.startsAt),
    endsAt: toLocalIso(c.endsAt),
    status: c.status,
    active: slotIsOfferable(c, now),
    releasedAt: toLocalIso(c.releasedAt),
    offers: { total: c.offersTotal, pending: c.pendingOffer },
  };
}
