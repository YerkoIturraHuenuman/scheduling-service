import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { ordenarListaEspera } from '@/lista-espera/domain/entities/entrada-lista-espera';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { createTestApp } from './support/test-app';

describe('HU-3 · a quién ofrecer el cupo (Postgres real)', () => {
  let app: INestApplication;
  let db: DbService;
  const http = () => request(app.getHttpServer());

  const cancelar = async (citaId: string) => {
    const res = await http().patch(`/api/v1/citas/${citaId}/estado`).send({ estado: 'cancelada', usuarioId: 'USR-01' }).expect(200);
    return res.body.cupoLiberado.id as number;
  };

  beforeAll(async () => {
    app = await createTestApp();
    db = app.get(DbService);
  });
  afterAll(async () => app.close());

  it('CA1: cupo de Cardiología → primero PAC-022, luego PAC-014; PAC-070 (otro centro) no aparece', async () => {
    const cupoId = await cancelar('CIT-0068');
    const { body } = await http().get(`/api/v1/cupos/${cupoId}/candidatos?limite=50`).expect(200);
    const ids = body.candidatos.map((c: any) => c.pacienteId);
    expect(ids.slice(0, 2)).toEqual(['PAC-022', 'PAC-014']);
    expect(ids).not.toContain('PAC-070');
    expect(ids.indexOf('PAC-031')).toBeGreaterThan(1); // Media va después de las Alta
    expect(body.candidatos[0].motivo).toContain('Prioridad Alta');
  });

  it('el orden que entrega Postgres coincide con la regla del dominio (R3)', async () => {
    const cupoId = await cancelar('CIT-0088');
    const { body } = await http().get(`/api/v1/cupos/${cupoId}/candidatos?limite=50`).expect(200);
    const desdeSql = body.candidatos.map((c: any) => ({ pacienteId: c.pacienteId, prioridad: c.prioridad, fechaIngreso: c.fechaIngreso }));
    expect(desdeSql.map((c: any) => c.pacienteId)).toEqual(ordenarListaEspera(desdeSql).map((c) => c.pacienteId));
  });

  it('R4: quien tiene otra cita a esa hora se salta (PAC-060 por CIT-0086) y aparece como omitido', async () => {
    const cupo = await db.client.cupo.findUnique({ where: { citaId: 'CIT-0088' }, select: { id: true } });
    const { body } = await http().get(`/api/v1/cupos/${cupo!.id}/candidatos`).expect(200);
    expect(body.candidatos[0].pacienteId).toBe('PAC-061');
    expect(body.omitidos).toEqual(
      expect.arrayContaining([expect.objectContaining({ pacienteId: 'PAC-060', motivo: expect.stringContaining('CIT-0086') })]),
    );
  });

  it('un cupo inexistente responde 404 y uno de la ruta con id inválido 400', async () => {
    await http().get('/api/v1/cupos/999999/candidatos').expect(404);
    await http().get('/api/v1/cupos/abc/candidatos').expect(400);
  });

  it('lista de espera paginada en el orden de R3', async () => {
    const { body } = await http().get('/api/v1/lista-espera?centroId=CEN-01&especialidadCodigo=3&pageSize=3').expect(200);
    expect(body.items).toHaveLength(3);
    expect(body.items.map((i: any) => i.pacienteId).slice(0, 2)).toEqual(['PAC-022', 'PAC-014']);
    expect(body.total).toBeGreaterThanOrEqual(9);
  });
});
