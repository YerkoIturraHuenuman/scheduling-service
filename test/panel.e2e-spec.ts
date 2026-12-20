import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app';

describe('HU-5 · panel de la jefa (Postgres real)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const periodo = 'centroId=CEN-01&desde=2026-12-16&hasta=2026-12-18';

  const liberarCupo = async (citaId: string) =>
    (await http().patch(`/api/v1/citas/${citaId}/estado`).send({ estado: 'cancelada', usuarioId: 'USR-01' }).expect(200)).body.cupoLiberado.id;
  const ofrecer = async (cupoId: number) =>
    (await http().post(`/api/v1/cupos/${cupoId}/ofertas`).send({ usuarioId: 'USR-01' }).expect(201)).body;
  const responder = async (ofertaId: number, respuesta: string) =>
    (await http().post(`/api/v1/ofertas/${ofertaId}/respuesta`).send({ respuesta, usuarioId: 'USR-02' }).expect(200)).body;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => app.close());

  it('sin actividad: cero cupos, sin tasas inventadas, y ya muestra horas perdidas del archivo', async () => {
    const { body } = await http().get(`/api/v1/panel/resumen?${periodo}`).expect(200);
    expect(body.cupos).toMatchObject({ liberados: 0, recuperados: 0, tasaRecuperacion: null });
    expect(body.ofertas).toMatchObject({ total: 0, tasaAceptacion: null });
    expect(body.horas.perdidas).toBeGreaterThan(0);
    expect(body.horas.porcentajePerdidas).toBeGreaterThan(0);
    expect(body.perdidasPorMotivo.map((m: any) => m.motivo)).toEqual(expect.arrayContaining(['no_asistio', 'cancelada_sin_dato_de_aviso']));
  });

  it('cuenta cupos liberados, recuperados y el historial de ofertas', async () => {
    const cupoA = await liberarCupo('CIT-0068');
    const o1 = await ofrecer(cupoA); // PAC-022
    const r1 = await responder(o1.id, 'rechaza');
    await responder(r1.siguienteOferta.id, 'acepta'); // PAC-014 → recupera
    const cupoB = await liberarCupo('CIT-0088');
    await ofrecer(cupoB); // pendiente

    const { body } = await http().get(`/api/v1/panel/resumen?${periodo}`).expect(200);
    expect(body.cupos).toMatchObject({ liberados: 2, recuperados: 1, enGestion: 1, perdidos: 0, tasaRecuperacion: 0.5 });
    expect(body.ofertas).toMatchObject({ total: 3, aceptadas: 1, rechazadas: 1, pendientes: 1, tasaAceptacion: 0.5 });
    expect(body.horas.recuperadas).toBe(0.5);
    expect(body.perdidasPorMotivo).toEqual(
      expect.arrayContaining([expect.objectContaining({ motivo: 'cupo_recuperado', citas: 1 })]),
    );

    const h = (await http().get(`/api/v1/panel/ofertas?${periodo}&pageSize=2`).expect(200)).body;
    expect(h.total).toBe(3);
    expect(h.items).toHaveLength(2);
    expect(h.items[0].id).toBeGreaterThan(h.items[1].id); // más reciente primero
    expect(h.items[0].ofrecidaPor.nombre).toContain('Camila');

    const rechazadas = (await http().get(`/api/v1/panel/ofertas?${periodo}&respuesta=rechaza`).expect(200)).body;
    expect(rechazadas.items.map((o: any) => o.pacienteId)).toEqual(['PAC-022']);
  });

  it('valida el período (400)', async () => {
    await http().get('/api/v1/panel/resumen?centroId=CEN-01&desde=ayer&hasta=2026-12-18').expect(400);
    await http().get('/api/v1/panel/resumen?centroId=CEN-01').expect(400);
  });

  it('expone la hora de referencia del centro para que el front sepa "hoy"', async () => {
    const { body } = await http().get('/api/v1/catalogos/ahora').expect(200);
    expect(body.fecha).toBe('2026-12-16');
  });
});
