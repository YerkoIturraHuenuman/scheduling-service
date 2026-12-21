import { Injectable } from '@nestjs/common';
import { PageDto } from '@/shared/application/dto/page.dto';
import { WaitlistEntry } from '../../domain/entities/waitlist-entry';
import { WaitlistRepositoryPort } from '../../domain/ports/waitlist-repository.port';
import { ListWaitlistQuery } from '../dto/list-waitlist.dto';

@Injectable()
export class ListWaitlistUseCase {
  constructor(private readonly waitlist: WaitlistRepositoryPort) {}

  async execute(q: ListWaitlistQuery): Promise<PageDto<WaitlistEntry>> {
    const pageSize = q.pageSize ?? 25;
    const page = q.page ?? 1;
    const { items, total } = await this.waitlist.list(
      { centerId: q.centerId, specialtyCode: q.specialtyCode },
      pageSize,
      (page - 1) * pageSize,
    );
    return { items, total, page, pageSize };
  }
}
