import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
import { createTestApp } from './support/test-app';

describe('HU-1/HU-2 · agenda y estados (Postgres real)', () => {
  let app: INestApplication;
  let db: DbService;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    db = app.get(DbService);
  });
  afterAll(async () => app.close());

  it('CA5: la agenda del 16-12 marca a PAC-052 con riesgo de inasistencia', async () => {
    const { body } = await http().get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01').expect(200);
    const pac052 = body.boxes.flatMap((b: any) => b.citas).find((c: any) => c.paciente.id === 'PAC-052');
    expect(pac052.paciente).toMatchObject({ riesgoInasistencia: true, inasistencias90d: 2 });
  });

  it('muestra la agenda por profesional y box con el estado de cada cita', async () => {
    const { body } = await http().get('/api/v1/agenda?fecha=2026-12-17&centroId=CEN-01').expect(200);
    expect(body.boxes.length).toBeGreaterThan(0);
    expect(body.boxes[0]).toMatchObject({ box: expect.any(String), profesional: { id: expect.any(String) } });
    expect(body.resumen.total).toBe(body.boxes.reduce((n: number, b: any) => n + b.citas.length, 0));
  });

  it('CA4: una cita atendida no puede pasar a no_asistio (422)', async () => {
    const { id } = (await db.queryOne(`SELECT id FROM citas WHERE estado = 'atendida' LIMIT 1`))!;
    const res = await http().patch(`/api/v1/citas/${id}/estado`).send({ estado: 'no_asistio', usuarioId: 'USR-01' }).expect(422);
    expect(res.body.code).toBe('TRANSICION_INVALIDA');
  });

  it('CA3 / R2: cancelar con más de 60 minutos libera cupo y la bitácora queda registrada', async () => {
    const { id } = (await db.queryOne(
      `SELECT id FROM citas WHERE estado = 'confirmada' AND inicio >= '2026-12-17' ORDER BY inicio LIMIT 1`,
    ))!;
    const res = await http().patch(`/api/v1/citas/${id}/estado`).send({ estado: 'cancelada', usuarioId: 'USR-01' }).expect(200);
    expect(res.body.cupoLiberado).toMatchObject({ citaId: id, estado: 'abierto' });
    const t = await db.query(`SELECT desde, hacia, usuario_id FROM cita_transiciones WHERE cita_id = $1`, [id]);
    expect(t).toEqual([{ desde: 'confirmada', hacia: 'cancelada', usuario_id: 'USR-01' }]);
  });

  it('un usuario inexistente se rechaza y la transacción no deja la cita a medias', async () => {
    const { id } = (await db.queryOne(`SELECT id FROM citas WHERE estado = 'agendada' AND inicio >= '2026-12-17' LIMIT 1`))!;
    await http().patch(`/api/v1/citas/${id}/estado`).send({ estado: 'confirmada', usuarioId: 'NO-EXISTE' }).expect(422);
    expect((await db.queryOne(`SELECT estado FROM citas WHERE id = $1`, [id]))!.estado).toBe('agendada');
  });

  it('R6: dos citas no pueden ocupar el mismo box a la misma hora; las canceladas no bloquean', async () => {
    const base = `INSERT INTO citas (centro_id, profesional_id, box, especialidad_codigo, tipo_consulta_codigo,
                  paciente_id, tipo_identificador, inicio, duracion_min, estado)
                  VALUES ('CEN-01','PROF-01','B1',3,1,$1,7,'2026-12-30 09:00',30,$2)`;
    await db.query(base, ['PAC-900', 'agendada']);
    await expect(db.query(base, ['PAC-901', 'agendada'])).rejects.toMatchObject({ code: '23P01' });
    await db.query(`UPDATE citas SET estado = 'cancelada' WHERE paciente_id = 'PAC-900'`);
    await expect(db.query(base, ['PAC-901', 'agendada'])).resolves.toBeDefined();
  });
});

describe('Extra · citas candidatas a recordatorio (Postgres real)', () => {
  let app: INestApplication;
  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => app.close());

  it('solo devuelve citas por confirmar que aún no empiezan, con su historial de inasistencias', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/api/v1/recordatorios/candidatas?centroId=CEN-01&fecha=2026-12-17')
      .expect(200);
    expect(body.length).toBeGreaterThan(0);
    expect(body[0]).toMatchObject({ citaId: expect.any(String), inasistencias90d: expect.any(Number), riesgoInasistencia: expect.any(Boolean) });
    const estados = await request(app.getHttpServer()).get('/api/v1/agenda?fecha=2026-12-17&centroId=CEN-01');
    const agendadas = estados.body.boxes.flatMap((b: any) => b.citas).filter((c: any) => c.estado === 'agendada').length;
    expect(body).toHaveLength(agendadas);
  });
});
