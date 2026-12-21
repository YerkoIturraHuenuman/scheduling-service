import { INestApplication } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import request from 'supertest';
import { createTestApp, authorizedClient, tokenFor } from './support/test-app';

describe('US-1/US-2 · schedule and statuses (Postgres real)', () => {
  let app: INestApplication;
  let db: DbService;
  const http = () => authorizedClient(app, 'secretary');

  beforeAll(async () => {
    app = await createTestApp();
    db = app.get(DbService);
  });
  afterAll(async () => app.close());

  it('CA5: the 16-12 schedule marks PAC-052 with no-show risk', async () => {
    const { body } = await http().get('/api/v1/schedule?date=2026-12-16&centerId=CEN-01').expect(200);
    const pac052 = body.rooms.flatMap((b: any) => b.appointments).find((c: any) => c.patient.id === 'PAC-052');
    expect(pac052.patient).toMatchObject({ noShowRisk: true, noShows90d: 2 });
  });

  it('shows the schedule by professional and room with each appointment\'s status', async () => {
    const { body } = await http().get('/api/v1/schedule?date=2026-12-17&centerId=CEN-01').expect(200);
    expect(body.rooms.length).toBeGreaterThan(0);
    expect(body.rooms[0]).toMatchObject({ room: expect.any(String), professional: { id: expect.any(String) } });
    expect(body.summary.total).toBe(body.rooms.reduce((n: number, b: any) => n + b.appointments.length, 0));
  });

  it('paginates rooms with cursor and keeps the full summary and filters on the server', async () => {
    const { body } = await http().get('/api/v1/schedule?date=2026-12-17&centerId=CEN-01&limit=2').expect(200);
    expect(body.rooms).toHaveLength(2);
    expect(body.nextCursor).toBe('2');
    expect(body.summary.total).toBe(51);
    expect(body.professionals.length).toBeGreaterThan(2);

    const second = await http().get(`/api/v1/schedule?date=2026-12-17&centerId=CEN-01&limit=2&cursor=${body.nextCursor}`).expect(200);
    expect(second.body.rooms).toHaveLength(2);
    expect(second.body.rooms[0].room).not.toBe(body.rooms[0].room);

    const filtered = await http().get('/api/v1/schedule?date=2026-12-17&centerId=CEN-01&status=scheduled').expect(200);
    expect(filtered.body.rooms.flatMap((r: any) => r.appointments).every((c: any) => c.status === 'scheduled')).toBe(true);
    expect(filtered.body.summary.total).toBe(51);
  });

  it('CA4: an attended appointment cannot change to no_show (422)', async () => {
    const { id } = (await db.client.appointment.findFirst({ where: { status: 'attended' }, select: { id: true } }))!;
    const res = await http().patch(`/api/v1/appointments/${id}/status`).send({ status: 'no_show' }).expect(422);
    expect(res.body.code).toBe('INVALID_TRANSITION');
  });

  it('CA3 / R2: cancelling with more than 60 minutes releases a slot and the audit log is recorded', async () => {
    const { id } = (await db.client.appointment.findFirst({
      where: { status: 'confirmed', startsAt: { gte: new Date('2026-12-17T00:00:00Z') } },
      orderBy: { startsAt: 'asc' },
      select: { id: true },
    }))!;
    const res = await http().patch(`/api/v1/appointments/${id}/status`).send({ status: 'cancelled' }).expect(200);
    expect(res.body.releasedSlot).toMatchObject({ appointmentId: id, status: 'open' });
    const t = await db.client.appointmentTransition.findMany({ where: { appointmentId: id }, select: { from: true, to: true, userId: true } });
    expect(t).toEqual([{ from: 'confirmed', to: 'cancelled', userId: 'USR-01' }]);
  });

  it('a non-existent user is rejected and the transaction does not leave the appointment half done', async () => {
    const { id } = (await db.client.appointment.findFirst({
      where: { status: 'scheduled', startsAt: { gte: new Date('2026-12-17T00:00:00Z') } },
      select: { id: true },
    }))!;
    await request(app.getHttpServer())
      .patch(`/api/v1/appointments/${id}/status`)
      .set('authorization', `Bearer ${tokenFor('secretary', { sub: 'NOT-EXISTS' })}`)
      .send({ status: 'confirmed' })
      .expect(422);
    expect((await db.client.appointment.findUnique({ where: { id } }))!.status).toBe('scheduled');
  });

  it('R6: two appointments cannot occupy the same room at the same time; cancelled ones do not block', async () => {
    const createAppointment = (patientId: string) =>
      db.client.appointment.create({
        data: {
          centerId: 'CEN-01', professionalId: 'PROF-01', room: 'B1', specialtyCode: 3, consultationTypeCode: 1,
          patientId, identifierType: 7, startsAt: new Date('2026-12-30T09:00:00Z'), durationMin: 30, status: 'scheduled',
        },
      });
    await createAppointment('PAC-900');
    await expect(createAppointment('PAC-901')).rejects.toMatchObject({ code: 'P2039' });
    await db.client.appointment.updateMany({ where: { patientId: 'PAC-900' }, data: { status: 'cancelled' } });
    await expect(createAppointment('PAC-901')).resolves.toBeDefined();
  });
});

describe('Extra · reminder candidate appointments (real Postgres)', () => {
  let app: INestApplication;
  const http = () => authorizedClient(app, 'secretary');
  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => app.close());

  it('only returns appointments to confirm that have not started yet, with their no-show history', async () => {
    const { body } = await http()
      .get('/api/v1/reminders/candidates?centerId=CEN-01&date=2026-12-17')
      .expect(200);
    expect(body.length).toBeGreaterThan(0);
    expect(body[0]).toMatchObject({ appointmentId: expect.any(String), noShows90d: expect.any(Number), noShowRisk: expect.any(Boolean) });
    const statuses = await http().get('/api/v1/schedule?date=2026-12-17&centerId=CEN-01');
    const scheduled = statuses.body.rooms.flatMap((b: any) => b.appointments).filter((c: any) => c.status === 'scheduled').length;
    expect(body).toHaveLength(scheduled);
  });
});
