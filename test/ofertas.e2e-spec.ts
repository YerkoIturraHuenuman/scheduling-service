import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { createTestApp } from './support/test-app';

describe('HU-4 · ofertas (Postgres real)', () => {
  let app: INestApplication;
  let db: DbService;
  const http = () => request(app.getHttpServer());

  const liberarCupo = async (citaId: string) =>
    (await http().patch(`/api/v1/citas/${citaId}/estado`).send({ estado: 'cancelada', usuarioId: 'USR-01' }).expect(200)).body
      .cupoLiberado.id as number;
  const ofrecer = async (cupoId: number) =>
    (await http().post(`/api/v1/cupos/${cupoId}/ofertas`).send({ usuarioId: 'USR-01' }).expect(201)).body;
  const responder = (ofertaId: number, respuesta: string) =>
    http().post(`/api/v1/ofertas/${ofertaId}/respuesta`).send({ respuesta, usuarioId: 'USR-02' });

  beforeAll(async () => {
    app = await createTestApp();
    db = app.get(DbService);
  });
  afterAll(async () => app.close());

  it('CA2 completo: PAC-022 rechaza → pasa a PAC-014 → acepta → cupo recuperado con cita nueva', async () => {
    const cupoId = await liberarCupo('CIT-0068');

    const o1 = await ofrecer(cupoId);
    expect(o1.pacienteId).toBe('PAC-022');

    const r1 = (await responder(o1.id, 'rechaza').expect(200)).body;
    expect(r1.siguienteOferta).toMatchObject({ pacienteId: 'PAC-014', orden: 2, respuesta: 'pendiente' });

    const historial = (await http().get(`/api/v1/cupos/${cupoId}/ofertas`).expect(200)).body;
    expect(historial.map((o: any) => [o.pacienteId, o.respuesta])).toEqual([['PAC-022', 'rechaza'], ['PAC-014', 'pendiente']]);
    expect(historial[0]).toMatchObject({ ofrecidaPor: 'USR-01', respondidaPor: 'USR-02', respondidaEn: expect.any(String) });

    const r2 = (await responder(r1.siguienteOferta.id, 'acepta').expect(200)).body;
    expect(r2.citaCreada.id).toMatch(/^CIT-/);
    expect(r2.cupo).toMatchObject({ estado: 'recuperado', vigente: false });

    // la persona ya no está en espera activa y la cita ocupa el horario del cupo
    const espera = await db.client.listaEspera.findFirst({ where: { pacienteId: 'PAC-014', especialidadCodigo: 3 } });
    expect(espera!.estado).toBe('asignada');
    const cita = await db.client.cita.findUnique({ where: { id: r2.citaCreada.id } });
    expect(cita).toMatchObject({ pacienteId: 'PAC-014', estado: 'agendada', origen: 'cupo_recuperado' });

    // un cupo recuperado ya no se ofrece
    await http().post(`/api/v1/cupos/${cupoId}/ofertas`).send({ usuarioId: 'USR-01' }).expect(409);
  });

  it('R5: el historial de ofertas no se puede borrar ni modificar (lo impide la base)', async () => {
    const rechazada = (await db.client.oferta.findFirst({ where: { respuesta: 'rechaza' } }))!;
    await expect(db.client.oferta.deleteMany()).rejects.toMatchObject({ code: expect.any(String) });
    await expect(db.client.oferta.update({ where: { id: rechazada.id }, data: { pacienteId: 'PAC-999' } })).rejects.toBeDefined();
    await expect(db.client.oferta.update({ where: { id: rechazada.id }, data: { respuesta: 'acepta' } })).rejects.toBeDefined();
    expect(await db.client.oferta.count({ where: { id: rechazada.id, respuesta: 'rechaza' } })).toBe(1);
  });

  it('no se puede ofrecer el cupo a otra persona mientras hay una oferta pendiente', async () => {
    const cupoId = await liberarCupo('CIT-0088');
    await ofrecer(cupoId);
    const res = await http().post(`/api/v1/cupos/${cupoId}/ofertas`).send({ usuarioId: 'USR-01' }).expect(409);
    expect(res.body.code).toBe('OFERTA_PENDIENTE_EXISTENTE');
  });

  it('una oferta respondida no se responde dos veces (409) y una inexistente da 404', async () => {
    const cupoId = await liberarCupo('CIT-0087');
    const o = await ofrecer(cupoId);
    await responder(o.id, 'no_contesta').expect(200);
    const otra = await responder(o.id, 'acepta').expect(409);
    expect(otra.body.code).toBe('OFERTA_YA_RESPONDIDA');
    await responder(999999, 'acepta').expect(404);
  });

  it('valida la respuesta (400) y el usuario (422)', async () => {
    const cupoId = await liberarCupo('CIT-0089');
    const o = await ofrecer(cupoId);
    await responder(o.id, 'tal_vez').expect(400);
    await http().post(`/api/v1/ofertas/${o.id}/respuesta`).send({ respuesta: 'rechaza', usuarioId: 'NO-EXISTE' }).expect(422);
    expect((await db.client.oferta.findUnique({ where: { id: BigInt(o.id) } }))!.respuesta).toBe('pendiente');
  });

  it('dos secretarias ofreciendo el mismo cupo a la vez: solo una oferta pendiente', async () => {
    const cupoId = await liberarCupo('CIT-0090');
    const resultados = await Promise.all(
      [1, 2, 3].map(() => http().post(`/api/v1/cupos/${cupoId}/ofertas`).send({ usuarioId: 'USR-01' })),
    );
    expect(resultados.filter((r) => r.status === 201)).toHaveLength(1);
    expect(resultados.filter((r) => r.status === 409)).toHaveLength(2);
    expect(await db.client.oferta.count({ where: { cupoId: BigInt(cupoId) } })).toBe(1);
  });
});
