import { Injectable } from '@nestjs/common';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { ReadSlotsPort } from '../../domain/ports/read-slots.port';
import { toSlotDto, SlotDto } from '../dto/slot.dto';
import { ListSlotsQuery } from '../dto/list-slots.query';

@Injectable()
export class ListSlotsUseCase {
  constructor(
    private readonly slots: ReadSlotsPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(q: ListSlotsQuery): Promise<SlotDto[]> {
    const now = this.clock.now();
    const slots = await this.slots.list({ centerId: q.centerId, status: q.status });
    return slots.map((c) => toSlotDto(c, now));
  }
}
