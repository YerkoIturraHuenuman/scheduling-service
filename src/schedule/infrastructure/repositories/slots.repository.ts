import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import type { Slot as SlotRow } from '@/shared/infrastructure/database/prisma/generated/client';
import { Slot, NewSlot } from '../../domain/entities/slot.entity';
import { SlotsRepositoryPort } from '../../domain/ports/slots-repository.port';

const map = (r: SlotRow): Slot => ({
  id: Number(r.id),
  appointmentId: r.appointmentId,
  centerId: r.centerId,
  professionalId: r.professionalId,
  room: r.room,
  specialtyCode: r.specialtyCode,
  startsAt: r.startsAt,
  endsAt: r.endsAt,
  status: r.status as Slot['status'],
  releasedAt: r.releasedAt,
  releasedBy: r.releasedBy,
});

@Injectable()
export class SlotsRepository extends SlotsRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async getForUpdate(slotId: number): Promise<Slot | null> {
    const row = await this.db.client.slot.findUnique({ where: { id: BigInt(slotId) } });
    return row ? map(row) : null;
  }

  async markRecovered(slotId: number, appointmentId: string, at: Date): Promise<void> {
    await this.db.client.slot.update({
      where: { id: BigInt(slotId) },
      data: { status: 'recovered', recoveredAppointmentId: appointmentId, recoveredAt: at },
    });
  }

  async create(slot: NewSlot, releasedAt: Date, releasedBy: string): Promise<Slot> {
    const row = await this.db.client.slot.create({
      data: {
        appointmentId: slot.appointmentId,
        centerId: slot.centerId,
        professionalId: slot.professionalId,
        room: slot.room,
        specialtyCode: slot.specialtyCode,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        releasedAt,
        releasedBy,
      },
    });
    return map(row);
  }
}
