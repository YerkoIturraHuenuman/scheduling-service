import { ClockPort } from '@/shared/application/ports/clock.port';
import { UnitOfWorkPort } from '@/shared/application/ports/unit-of-work.port';
import { Cita, EstadoCita } from '../../domain/entities/cita.entity';
import { Cupo, NuevoCupo } from '../../domain/entities/cupo.entity';
import { CitaNoEncontradaError } from '../../domain/errors/cita-no-encontrada.error';
import { TransicionInvalidaError } from '../../domain/errors/transicion-invalida.error';
import { CitasRepositoryPort } from '../../domain/ports/citas-repository.port';
import { CuposRepositoryPort } from '../../domain/ports/cupos-repository.port';
import { CambiarEstadoCitaUseCase } from './cambiar-estado-cita.use-case';

class CitasFake extends CitasRepositoryPort {
  transiciones: Array<{ id: string; desde: string; hacia: string; usuario: string }> = [];
  constructor(private cita: Cita | null) {
    super();
  }
  async obtenerParaActualizar() {
    return this.cita;
  }
  async guardarTransicion(cita: Cita, desde: EstadoCita, usuario: string) {
    this.transiciones.push({ id: cita.id, desde, hacia: cita.estado, usuario });
  }
  async buscarCitaQueSeCruza() {
    return null;
  }
  async crearDesdeCupo() {
    return 'CIT-NUEVA';
  }
}

class CuposFake extends CuposRepositoryPort {
  creados: NuevoCupo[] = [];
  async obtenerParaActualizar() {
    return null;
  }
  async marcarRecuperado() {}
  async crear(cupo: NuevoCupo, liberadoEn: Date, liberadoPor: string): Promise<Cupo> {
    this.creados.push(cupo);
    return { id: 1, ...cupo, estado: 'abierto', liberadoEn, liberadoPor };
  }
}

const uow: UnitOfWorkPort = { run: (w) => w() };
const reloj = (iso: string): ClockPort => ({ now: () => new Date(iso) });
const cita = (estado: EstadoCita) =>
  new Cita('CIT-1', 'CEN-01', 'PROF-01', 'B1', 3, 'PAC-001', new Date('2026-12-17T10:00:00Z'), 30, estado);

describe('CambiarEstadoCitaUseCase', () => {
  it('cancelar con anticipación guarda la transición y libera el cupo', async () => {
    const citas = new CitasFake(cita('confirmada'));
    const cupos = new CuposFake();
    const uc = new CambiarEstadoCitaUseCase(citas, cupos, uow, reloj('2026-12-16T12:00:00Z'));

    const res = await uc.execute('CIT-1', { estado: 'cancelada', usuarioId: 'USR-01' });

    expect(res.cita).toMatchObject({ estadoAnterior: 'confirmada', estado: 'cancelada' });
    expect(res.cupoLiberado).toMatchObject({ citaId: 'CIT-1', centroId: 'CEN-01', especialidadCodigo: 3, estado: 'abierto' });
    expect(citas.transiciones).toEqual([{ id: 'CIT-1', desde: 'confirmada', hacia: 'cancelada', usuario: 'USR-01' }]);
    expect(cupos.creados).toHaveLength(1);
  });

  it('CA3: cancelar 30 minutos antes cambia el estado pero no crea cupo', async () => {
    const cupos = new CuposFake();
    const uc = new CambiarEstadoCitaUseCase(new CitasFake(cita('confirmada')), cupos, uow, reloj('2026-12-17T09:30:00Z'));

    const res = await uc.execute('CIT-1', { estado: 'cancelada', usuarioId: 'USR-01' });

    expect(res.cita.estado).toBe('cancelada');
    expect(res.cupoLiberado).toBeNull();
    expect(cupos.creados).toHaveLength(0);
  });

  it('CA4: marcar no_asistio una cita atendida se rechaza y no escribe nada', async () => {
    const citas = new CitasFake(cita('atendida'));
    const cupos = new CuposFake();
    const uc = new CambiarEstadoCitaUseCase(citas, cupos, uow, reloj('2026-12-17T11:00:00Z'));

    await expect(uc.execute('CIT-1', { estado: 'no_asistio', usuarioId: 'USR-01' })).rejects.toBeInstanceOf(
      TransicionInvalidaError,
    );
    expect(citas.transiciones).toHaveLength(0);
    expect(cupos.creados).toHaveLength(0);
  });

  it('cita inexistente', async () => {
    const uc = new CambiarEstadoCitaUseCase(new CitasFake(null), new CuposFake(), uow, reloj('2026-12-16T12:00:00Z'));
    await expect(uc.execute('CIT-9', { estado: 'confirmada', usuarioId: 'USR-01' })).rejects.toBeInstanceOf(
      CitaNoEncontradaError,
    );
  });
});
