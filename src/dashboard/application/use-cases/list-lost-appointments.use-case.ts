import { Injectable } from '@nestjs/common';
import { PageDto } from '@/shared/application/dto/page.dto';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { DashboardQueryPort } from '../../domain/ports/dashboard-query.port';
import { LostAppointmentDto, LostAppointmentsQuery } from '../dto/dashboard.dto';

@Injectable()
export class ListLostAppointmentsUseCase {
  constructor(private readonly dashboard: DashboardQueryPort) {}

  async execute(q: LostAppointmentsQuery): Promise<PageDto<LostAppointmentDto>> {
    const page = q.page ?? 1;
    const pageSize = q.pageSize ?? 15;
    const { items, total } = await this.dashboard.lostAppointments(
      { centerId: q.centerId, from: q.from, to: q.to, search: q.search },
      q.reason,
      pageSize,
      (page - 1) * pageSize,
    );
    return { items: items.map((a) => ({ ...a, startsAt: toLocalIso(a.startsAt) })), total, page, pageSize };
  }
}
