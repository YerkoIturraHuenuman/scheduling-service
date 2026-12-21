import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { DashboardQueryPort } from '../../domain/ports/dashboard-query.port';
import { DashboardQuery, DashboardSummaryDto } from '../dto/dashboard.dto';

@Injectable()
export class GetDashboardSummaryUseCase {
  constructor(
    private readonly dashboard: DashboardQueryPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(q: DashboardQuery): Promise<DashboardSummaryDto> {
    const now = this.clock.now();
    const summary = await this.dashboard.summary({ centerId: q.centerId, from: q.from, to: q.to }, now);
    return { centerId: q.centerId, period: { from: q.from, to: q.to }, referenceDate: toLocalIso(now), ...summary };
  }
}
