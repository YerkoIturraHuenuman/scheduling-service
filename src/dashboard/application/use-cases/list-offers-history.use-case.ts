import { Injectable } from '@nestjs/common';
import { PageDto } from '@/shared/application/dto/page.dto';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { DashboardQueryPort } from '../../domain/ports/dashboard-query.port';
import { OffersHistoryQuery, OfferHistoryDto } from '../dto/dashboard.dto';

@Injectable()
export class ListOffersHistoryUseCase {
  constructor(private readonly dashboard: DashboardQueryPort) {}

  async execute(q: OffersHistoryQuery): Promise<PageDto<OfferHistoryDto>> {
    const page = q.page ?? 1;
    const pageSize = q.pageSize ?? 20;
    const { items, total } = await this.dashboard.offersHistory(
      { centerId: q.centerId, from: q.from, to: q.to, response: q.response, search: q.search },
      pageSize,
      (page - 1) * pageSize,
    );
    return {
      items: items.map((o) => ({
        ...o,
        offeredAt: toLocalIso(o.offeredAt),
        answeredAt: o.answeredAt && toLocalIso(o.answeredAt),
        slot: { ...o.slot, startsAt: toLocalIso(o.slot.startsAt) },
      })),
      total,
      page,
      pageSize,
    };
  }
}
