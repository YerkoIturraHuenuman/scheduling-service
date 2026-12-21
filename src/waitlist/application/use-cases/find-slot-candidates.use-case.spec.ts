import { WaitlistEntry } from '../../domain/entities/waitlist-entry';
import { CandidatesCriteria, WaitlistRepositoryPort } from '../../domain/ports/waitlist-repository.port';
import { FindSlotCandidatesUseCase } from './find-slot-candidates.use-case';

const entry = (patientId: string, priority: WaitlistEntry['priority'], date: string): WaitlistEntry => ({
  id: 1, patientId, identifierType: 7, specialtyCode: 3, centerId: 'CEN-01', priority, entryDate: date,
});

class RepoFake extends WaitlistRepositoryPort {
  criteria?: CandidatesCriteria;
  limit?: number;
  async findCandidates(c: CandidatesCriteria, limit: number) {
    this.criteria = c;
    this.limit = limit;
    return [entry('PAC-022', 'High', '2026-11-28'), entry('PAC-014', 'High', '2026-12-01')];
  }
  async countEligible() {
    return 3;
  }
  async findSkippedByConflict() {
    return [{ ...entry('PAC-060', 'High', '2026-11-01'), appointmentId: 'CIT-0086', appointmentStartsAt: new Date('2026-12-17T10:00:00Z') }];
  }
  async list() {
    return { items: [], total: 0 };
  }
  async markAssigned() {}
}

describe('FindSlotCandidatesUseCase', () => {
  const input = { centerId: 'CEN-01', specialtyCode: 3, startsAt: new Date('2026-12-17T10:00:00Z'), endsAt: new Date('2026-12-17T10:30:00Z') };

  it('numbers the candidates and explains each position', async () => {
    const res = await new FindSlotCandidatesUseCase(new RepoFake()).execute(input);
    expect(res.candidates.map((c) => [c.position, c.patientId])).toEqual([[1, 'PAC-022'], [2, 'PAC-014']]);
    expect(res.candidates[0].reason).toContain('Prioridad Alta');
    expect(res.totalEligible).toBe(3);
  });

  it('R4: reports who is skipped and why', async () => {
    const res = await new FindSlotCandidatesUseCase(new RepoFake()).execute(input);
    expect(res.skipped[0]).toMatchObject({ patientId: 'PAC-060' });
    expect(res.skipped[0].reason).toContain('CIT-0086');
    expect(res.skipped[0].reason).toContain('10:00');
  });

  it('bounds the requested limit (1 to 50) to avoid huge lists', async () => {
    const repo = new RepoFake();
    const uc = new FindSlotCandidatesUseCase(repo);
    await uc.execute({ ...input, limit: 5000 });
    expect(repo.limit).toBe(50);
    await uc.execute({ ...input, limit: 0 });
    expect(repo.limit).toBe(1);
  });

  it('passes the already offered patients as excluded', async () => {
    const repo = new RepoFake();
    await new FindSlotCandidatesUseCase(repo).execute({ ...input, excludePatientIds: ['PAC-022'] });
    expect(repo.criteria?.excludePatientIds).toEqual(['PAC-022']);
  });
});
