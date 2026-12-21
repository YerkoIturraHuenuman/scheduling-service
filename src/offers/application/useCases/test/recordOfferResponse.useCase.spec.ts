import { SlotCandidates } from '../../../domain/entities/offerCandidate.entity';
import { OfferSlot } from '../../../domain/entities/offerSlot.entity';
import { NewOffer, Offer, RecordableResponse } from '../../../domain/entities/offer.entity';
import { SlotNotAvailableError } from '../../../domain/errors/slotNotAvailable.error';
import { OfferAlreadyAnsweredError, NoCandidatesError } from '../../../domain/errors/offerErrors';
import { CandidatesPort } from '../../../domain/ports/candidates.port';
import { ReadSlotsPort } from '../../../domain/ports/readSlots.port';
import { OffersRepositoryPort } from '../../../domain/ports/offersRepository.port';
import { SlotRecoveryPort } from '../../../domain/ports/slotRecovery.port';
import { OfferSlotUseCase } from '../offerSlot.useCase';
import { RecordOfferResponseUseCase } from '../recordOfferResponse.useCase';
import { uow, clock, slotBase, WAITING } from '../../fixtures/recordOfferResponse.useCase.fixtures';

class SlotsFake extends ReadSlotsPort {
  constructor(public slot: OfferSlot) {
    super();
  }
  async get() { return this.slot; }
  async getForUpdate() { return this.slot; }
  async list() { return [this.slot]; }
}

class CandidatesFake extends CandidatesPort {
  async find(_c: OfferSlot, o: { excludePatientIds: string[]; limit?: number }): Promise<SlotCandidates> {
    const candidates = WAITING.filter((e) => !o.excludePatientIds.includes(e.patientId)).slice(0, o.limit ?? 5);
    return { candidates, totalEligible: candidates.length, skipped: [] };
  }
}

class OffersFake extends OffersRepositoryPort {
  rows: Offer[] = [];
  async create(n: NewOffer, at: Date, por: string) {
    const o: Offer = {
      id: this.rows.length + 1, ...n, identifierType: 7, response: 'pending',
      offeredAt: at, offeredBy: por, answeredAt: null, answeredBy: null,
    };
    this.rows.push(o);
    return o;
  }
  async get(id: number) { return this.rows.find((o) => o.id === id) ?? null; }
  async getForUpdate(id: number) { return this.get(id); }
  async recordResponse(id: number, r: RecordableResponse, at: Date, por: string) {
    const o = this.rows.find((x) => x.id === id)!;
    o.response = r; o.answeredAt = at; o.answeredBy = por;
    return o;
  }
  async listBySlot() { return this.rows; }
  async getPendingBySlot() { return this.rows.find((o) => o.response === 'pending') ?? null; }
  async patientsAlreadyOffered() { return this.rows.map((o) => o.patientId); }
  async nextOrder() { return this.rows.length + 1; }
}

class RecoveryFake extends SlotRecoveryPort {
  calls: string[] = [];
  async recover(d: { patientId: string }) {
    this.calls.push(d.patientId);
    return { appointmentId: 'CIT-1000' };
  }
}

function build(slot = slotBase) {
  const slots = new SlotsFake(slot);
  const offers = new OffersFake();
  const recovery = new RecoveryFake();
  const offerSlot = new OfferSlotUseCase(slots, offers, new CandidatesFake(), uow, clock);
  const respond = new RecordOfferResponseUseCase(slots, offers, recovery, offerSlot, uow, clock);
  return { slots, offers, recovery, offerSlot, respond };
}

describe('Slot offers (R5)', () => {
  it('CA1: offers first to PAC-022', async () => {
    const { offerSlot } = build();
    const offer = await offerSlot.execute(1, 'USR-01');
    expect(offer).toMatchObject({ patientId: 'PAC-022', order: 1, response: 'pending', offeredBy: 'USR-01' });
  });

  it('CA2: if PAC-022 rejects, the slot goes to PAC-014 and both offers are recorded', async () => {
    const { offerSlot, respond, offers } = build();
    const first = await offerSlot.execute(1, 'USR-01');

    const res = await respond.execute(first.id, { response: 'rejected' }, 'USR-01');

    expect(res.nextOffer).toMatchObject({ patientId: 'PAC-014', order: 2, response: 'pending' });
    expect(offers.rows.map((o) => [o.patientId, o.response])).toEqual([['PAC-022', 'rejected'], ['PAC-014', 'pending']]);
  });

  it('not answering also moves on to the next one', async () => {
    const { offerSlot, respond } = build();
    const first = await offerSlot.execute(1, 'USR-01');
    const res = await respond.execute(first.id, { response: 'no_answer' }, 'USR-01');
    expect(res.nextOffer?.patientId).toBe('PAC-014');
  });

  it('accepting recovers the slot and does not generate another offer', async () => {
    const { offerSlot, respond, recovery, offers } = build();
    const first = await offerSlot.execute(1, 'USR-01');

    const res = await respond.execute(first.id, { response: 'accepted' }, 'USR-02');

    expect(res.createdAppointment).toEqual({ id: 'CIT-1000' });
    expect(res.nextOffer).toBeNull();
    expect(recovery.calls).toEqual(['PAC-022']);
    expect(offers.rows).toHaveLength(1);
  });

  it('when the list runs out it reports that no candidates remain', async () => {
    const { offerSlot, respond } = build();
    let offer = await offerSlot.execute(1, 'USR-01');
    let res = await respond.execute(offer.id, { response: 'rejected' }, 'USR-01');
    res = await respond.execute(res.nextOffer!.id, { response: 'rejected' }, 'USR-01');
    res = await respond.execute(res.nextOffer!.id, { response: 'no_answer' }, 'USR-01');
    expect(res.nextOffer).toBeNull();
    expect(res.noMoreCandidates).toBe(true);
    await expect(offerSlot.execute(1, 'USR-01')).rejects.toBeInstanceOf(NoCandidatesError);
  });

  it('an already answered offer cannot be answered again', async () => {
    const { offerSlot, respond } = build();
    const offer = await offerSlot.execute(1, 'USR-01');
    await respond.execute(offer.id, { response: 'rejected' }, 'USR-01');
    await expect(respond.execute(offer.id, { response: 'accepted' }, 'USR-01')).rejects.toBeInstanceOf(
      OfferAlreadyAnsweredError,
    );
  });

  it('a slot whose time has already passed is not offered', async () => {
    const { offerSlot } = build({ ...slotBase, startsAt: new Date('2026-12-16T11:00:00Z'), endsAt: new Date('2026-12-16T11:30:00Z') });
    await expect(offerSlot.execute(1, 'USR-01')).rejects.toBeInstanceOf(SlotNotAvailableError);
  });
});
