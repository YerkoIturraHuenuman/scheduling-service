import { ClockPort } from '@/shared/application/ports/clock.port';
import { UnitOfWorkPort } from '@/shared/application/ports/unit-of-work.port';
import { CandidatosDeCupo } from '../../domain/entities/candidato-oferta.entity';
import { CupoParaOferta } from '../../domain/entities/cupo-para-oferta.entity';
import { NuevaOferta, Oferta, RespuestaRegistrable } from '../../domain/entities/oferta.entity';
import { CupoNoDisponibleError } from '../../domain/errors/cupo-no-disponible.error';
import { OfertaYaRespondidaError, SinCandidatosError } from '../../domain/errors/oferta-errors';
import { CandidatosPort } from '../../domain/ports/candidatos.port';
import { CuposLecturaPort } from '../../domain/ports/cupos-lectura.port';
import { OfertasRepositoryPort } from '../../domain/ports/ofertas-repository.port';
import { RecuperacionCupoPort } from '../../domain/ports/recuperacion-cupo.port';
import { OfrecerCupoUseCase } from './ofrecer-cupo.use-case';
import { RegistrarRespuestaOfertaUseCase } from './registrar-respuesta-oferta.use-case';

const AHORA = new Date('2026-12-16T12:00:00Z');
const uow: UnitOfWorkPort = { run: (w) => w() };
const clock: ClockPort = { now: () => AHORA };

const cupoBase: CupoParaOferta = {
  id: 1, citaId: 'CIT-0068', centroId: 'CEN-01', profesionalId: 'PROF-01', profesionalNombre: 'Dra. X', box: 'B1',
  especialidadCodigo: 3, especialidadNombre: 'Cardiología', inicio: new Date('2026-12-17T09:00:00Z'),
  fin: new Date('2026-12-17T09:30:00Z'), estado: 'abierto', liberadoEn: AHORA, ofertasTotal: 0, ofertaPendiente: null,
};

// Lista de espera del CA1/CA2, en el orden que entregaría la base
const ESPERA = [
  { posicion: 1, listaEsperaId: 22, pacienteId: 'PAC-022', tipoIdentificador: 7, prioridad: 'Alta', fechaIngreso: '2026-11-28', motivo: 'Alta, 28-11' },
  { posicion: 2, listaEsperaId: 14, pacienteId: 'PAC-014', tipoIdentificador: 7, prioridad: 'Alta', fechaIngreso: '2026-12-01', motivo: 'Alta, 01-12' },
  { posicion: 3, listaEsperaId: 31, pacienteId: 'PAC-031', tipoIdentificador: 7, prioridad: 'Media', fechaIngreso: '2026-11-20', motivo: 'Media, 20-11' },
];

class CuposFake extends CuposLecturaPort {
  constructor(public cupo: CupoParaOferta) {
    super();
  }
  async obtener() { return this.cupo; }
  async obtenerParaActualizar() { return this.cupo; }
  async listar() { return [this.cupo]; }
}

class CandidatosFake extends CandidatosPort {
  async buscar(_c: CupoParaOferta, o: { excluirPacienteIds: string[]; limite?: number }): Promise<CandidatosDeCupo> {
    const candidatos = ESPERA.filter((e) => !o.excluirPacienteIds.includes(e.pacienteId)).slice(0, o.limite ?? 5);
    return { candidatos, totalElegibles: candidatos.length, omitidos: [] };
  }
}

class OfertasFake extends OfertasRepositoryPort {
  filas: Oferta[] = [];
  async crear(n: NuevaOferta, en: Date, por: string) {
    const o: Oferta = {
      id: this.filas.length + 1, ...n, tipoIdentificador: 7, respuesta: 'pendiente',
      ofrecidaEn: en, ofrecidaPor: por, respondidaEn: null, respondidaPor: null,
    };
    this.filas.push(o);
    return o;
  }
  async obtener(id: number) { return this.filas.find((o) => o.id === id) ?? null; }
  async obtenerParaActualizar(id: number) { return this.obtener(id); }
  async registrarRespuesta(id: number, r: RespuestaRegistrable, en: Date, por: string) {
    const o = this.filas.find((x) => x.id === id)!;
    o.respuesta = r; o.respondidaEn = en; o.respondidaPor = por;
    return o;
  }
  async listarPorCupo() { return this.filas; }
  async obtenerPendienteDeCupo() { return this.filas.find((o) => o.respuesta === 'pendiente') ?? null; }
  async pacientesYaOfrecidos() { return this.filas.map((o) => o.pacienteId); }
  async siguienteOrden() { return this.filas.length + 1; }
}

class RecuperacionFake extends RecuperacionCupoPort {
  llamadas: string[] = [];
  async recuperar(d: { pacienteId: string }) {
    this.llamadas.push(d.pacienteId);
    return { citaId: 'CIT-1000' };
  }
}

function armar(cupo = cupoBase) {
  const cupos = new CuposFake(cupo);
  const ofertas = new OfertasFake();
  const recuperacion = new RecuperacionFake();
  const ofrecer = new OfrecerCupoUseCase(cupos, ofertas, new CandidatosFake(), uow, clock);
  const responder = new RegistrarRespuestaOfertaUseCase(cupos, ofertas, recuperacion, ofrecer, uow, clock);
  return { cupos, ofertas, recuperacion, ofrecer, responder };
}

describe('Ofertas de cupo (R5)', () => {
  it('CA1: ofrece primero a PAC-022', async () => {
    const { ofrecer } = armar();
    const oferta = await ofrecer.execute(1, { usuarioId: 'USR-01' });
    expect(oferta).toMatchObject({ pacienteId: 'PAC-022', orden: 1, respuesta: 'pendiente', ofrecidaPor: 'USR-01' });
  });

  it('CA2: si PAC-022 rechaza, el cupo pasa a PAC-014 y quedan registradas las dos ofertas', async () => {
    const { ofrecer, responder, ofertas } = armar();
    const primera = await ofrecer.execute(1, { usuarioId: 'USR-01' });

    const res = await responder.execute(primera.id, { respuesta: 'rechaza', usuarioId: 'USR-01' });

    expect(res.siguienteOferta).toMatchObject({ pacienteId: 'PAC-014', orden: 2, respuesta: 'pendiente' });
    expect(ofertas.filas.map((o) => [o.pacienteId, o.respuesta])).toEqual([['PAC-022', 'rechaza'], ['PAC-014', 'pendiente']]);
  });

  it('no contestar también pasa a la siguiente', async () => {
    const { ofrecer, responder } = armar();
    const primera = await ofrecer.execute(1, { usuarioId: 'USR-01' });
    const res = await responder.execute(primera.id, { respuesta: 'no_contesta', usuarioId: 'USR-01' });
    expect(res.siguienteOferta?.pacienteId).toBe('PAC-014');
  });

  it('aceptar recupera el cupo y no genera otra oferta', async () => {
    const { ofrecer, responder, recuperacion, ofertas } = armar();
    const primera = await ofrecer.execute(1, { usuarioId: 'USR-01' });

    const res = await responder.execute(primera.id, { respuesta: 'acepta', usuarioId: 'USR-02' });

    expect(res.citaCreada).toEqual({ id: 'CIT-1000' });
    expect(res.siguienteOferta).toBeNull();
    expect(recuperacion.llamadas).toEqual(['PAC-022']);
    expect(ofertas.filas).toHaveLength(1);
  });

  it('cuando se agota la lista informa que no quedan candidatos', async () => {
    const { ofrecer, responder } = armar();
    let oferta = await ofrecer.execute(1, { usuarioId: 'USR-01' });
    let res = await responder.execute(oferta.id, { respuesta: 'rechaza', usuarioId: 'USR-01' });
    res = await responder.execute(res.siguienteOferta!.id, { respuesta: 'rechaza', usuarioId: 'USR-01' });
    res = await responder.execute(res.siguienteOferta!.id, { respuesta: 'no_contesta', usuarioId: 'USR-01' });
    expect(res.siguienteOferta).toBeNull();
    expect(res.sinMasCandidatos).toBe(true);
    await expect(ofrecer.execute(1, { usuarioId: 'USR-01' })).rejects.toBeInstanceOf(SinCandidatosError);
  });

  it('una oferta ya respondida no se puede responder otra vez', async () => {
    const { ofrecer, responder } = armar();
    const oferta = await ofrecer.execute(1, { usuarioId: 'USR-01' });
    await responder.execute(oferta.id, { respuesta: 'rechaza', usuarioId: 'USR-01' });
    await expect(responder.execute(oferta.id, { respuesta: 'acepta', usuarioId: 'USR-01' })).rejects.toBeInstanceOf(
      OfertaYaRespondidaError,
    );
  });

  it('no se ofrece un cupo cuya hora ya pasó', async () => {
    const { ofrecer } = armar({ ...cupoBase, inicio: new Date('2026-12-16T11:00:00Z'), fin: new Date('2026-12-16T11:30:00Z') });
    await expect(ofrecer.execute(1, { usuarioId: 'USR-01' })).rejects.toBeInstanceOf(CupoNoDisponibleError);
  });
});
