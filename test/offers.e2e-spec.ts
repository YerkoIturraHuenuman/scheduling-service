import { INestApplication } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import request from 'supertest';
import { createTestApp, authorizedClient, tokenFor } from './support/test-app';

describe('US-4 · offers (real Postgres)', () => {
  let app: INestApplication;
  let db: DbService;
  const http = () => authorizedClient(app, 'secretary');
  const secondHttp = () => authorizedClient(app, 'secondSecretary');

  const slotRelease = async (appointmentId: string) =>
    (await http().patch(`/api/v1/appointments/${appointmentId}/status`).send({ status: 'cancelled' }).expect(200)).body
      .releasedSlot.id as number;
  const offer = async (slotId: number) =>
    (await http().post(`/api/v1/slots/${slotId}/offers`).send({}).expect(201)).body;
  const respond = (offerId: number, response: string) =>
    secondHttp().post(`/api/v1/offers/${offerId}/response`).send({ response });

  beforeAll(async () => {
    app = await createTestApp();
    db = app.get(DbService);
  });
  afterAll(async () => app.close());

  it('CA2 complete: PAC-022 rejects → moves to PAC-014 → accepts → slot recovered with a new appointment', async () => {
    const slotId = await slotRelease('CIT-0068');

    const o1 = await offer(slotId);
    expect(o1.patientId).toBe('PAC-022');

    const r1 = (await respond(o1.id, 'rejected').expect(200)).body;
    expect(r1.nextOffer).toMatchObject({ patientId: 'PAC-014', order: 2, response: 'pending' });

    const history = (await http().get(`/api/v1/slots/${slotId}/offers`).expect(200)).body;
    expect(history.map((o: any) => [o.patientId, o.response])).toEqual([['PAC-022', 'rejected'], ['PAC-014', 'pending']]);
    expect(history[0]).toMatchObject({ offeredBy: 'USR-01', answeredBy: 'USR-02', answeredAt: expect.any(String) });

    const r2 = (await respond(r1.nextOffer.id, 'accepted').expect(200)).body;
    expect(r2.createdAppointment.id).toMatch(/^CIT-/);
    expect(r2.slot).toMatchObject({ status: 'recovered', active: false });

    const waiting = await db.client.waitlist.findFirst({ where: { patientId: 'PAC-014', specialtyCode: 3 } });
    expect(waiting!.status).toBe('assigned');
    const appointment = await db.client.appointment.findUnique({ where: { id: r2.createdAppointment.id } });
    expect(appointment).toMatchObject({ patientId: 'PAC-014', status: 'confirmed', origin: 'recovered_slot' });

    await http().post(`/api/v1/slots/${slotId}/offers`).send({}).expect(409);
  });

  it('R5: the offer history cannot be deleted or modified (the database prevents it)', async () => {
    const rejected = (await db.client.offer.findFirst({ where: { response: 'rejected' } }))!;
    await expect(db.client.offer.deleteMany()).rejects.toMatchObject({ code: expect.any(String) });
    await expect(db.client.offer.update({ where: { id: rejected.id }, data: { patientId: 'PAC-999' } })).rejects.toBeDefined();
    await expect(db.client.offer.update({ where: { id: rejected.id }, data: { response: 'accepted' } })).rejects.toBeDefined();
    expect(await db.client.offer.count({ where: { id: rejected.id, response: 'rejected' } })).toBe(1);
  });

  it('the slot cannot be offered to someone else while an offer is pending', async () => {
    const slotId = await slotRelease('CIT-0088');
    await offer(slotId);
    const res = await http().post(`/api/v1/slots/${slotId}/offers`).send({}).expect(409);
    expect(res.body.code).toBe('EXISTING_PENDING_OFFER');
  });

  it('an answered offer is not answered twice (409) and a non-existent one gives 404', async () => {
    const slotId = await slotRelease('CIT-0087');
    const o = await offer(slotId);
    await respond(o.id, 'no_answer').expect(200);
    const other = await respond(o.id, 'accepted').expect(409);
    expect(other.body.code).toBe('OFFER_ALREADY_ANSWERED');
    await respond(999999, 'accepted').expect(404);
  });

  it('validates the response (400) and the user (422)', async () => {
    const slotId = await slotRelease('CIT-0089');
    const o = await offer(slotId);
    await respond(o.id, 'maybe').expect(400);
    await request(app.getHttpServer())
      .post(`/api/v1/offers/${o.id}/response`)
      .set('authorization', `Bearer ${tokenFor('secretary', { sub: 'NOT-EXISTS' })}`)
      .send({ response: 'rejected' })
      .expect(422);
    expect((await db.client.offer.findUnique({ where: { id: BigInt(o.id) } }))!.response).toBe('pending');
  });

  it('two secretaries offering the same slot at once: only one pending offer', async () => {
    const slotId = await slotRelease('CIT-0090');
    const results = await Promise.all(
      [1, 2, 3].map(() => http().post(`/api/v1/slots/${slotId}/offers`).send({})),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(2);
    expect(await db.client.offer.count({ where: { slotId: BigInt(slotId) } })).toBe(1);
  });
});
