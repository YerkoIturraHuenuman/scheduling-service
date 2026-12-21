import { SlotFilter } from '../../domain/entities/slotFilter.entity';
import { ListSlotsQuery } from '../dto/listSlots.query';

export abstract class SlotFilterMapper {
  static toModel(query: ListSlotsQuery): SlotFilter {
    return { centerId: query.centerId, status: query.status };
  }
}
