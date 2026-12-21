import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { Candidate, Skipped } from '../../domain/entities/candidate.entity';
import { explainPosition } from '../../domain/entities/waitlist-entry';
import { WaitlistRepositoryPort } from '../../domain/ports/waitlist-repository.port';
import { FindCandidatesInput, CandidatesResult } from '../dto/candidates.dto';
import { DEFAULT_LIMIT, MAX_LIMIT } from '../constants/find-slot-candidates.use-case.constants';

@Injectable()
export class FindSlotCandidatesUseCase {
  constructor(private readonly waitlist: WaitlistRepositoryPort) {}

  async execute(input: FindCandidatesInput): Promise<CandidatesResult> {
    const limit = Math.min(Math.max(input.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const criteria = {
      centerId: input.centerId,
      specialtyCode: input.specialtyCode,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      excludePatientIds: input.excludePatientIds ?? [],
    };

    const entries = await this.waitlist.findCandidates(criteria, limit);
    const totalEligible = await this.waitlist.countEligible(criteria);
    const conflicts = await this.waitlist.findSkippedByConflict(criteria, 20);

    const candidates: Candidate[] = entries.map((e, i) => ({
      ...e,
      position: i + 1,
      reason: explainPosition(e, i + 1, totalEligible),
    }));

    const skipped: Skipped[] = conflicts.map((c) => ({
      patientId: c.patientId,
      priority: c.priority,
      entryDate: c.entryDate,
      reason: `Ya tiene la cita ${c.appointmentId} a las ${toLocalIso(c.appointmentStartsAt).slice(11, 16)}, que se cruza con este cupo.`,
    }));

    return { candidates, totalEligible, skipped };
  }
}
