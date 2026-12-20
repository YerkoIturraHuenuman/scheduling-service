import { Cita, ESTADOS_CITA, EstadoCita } from './cita.entity';
import { TransicionInvalidaError } from '../errors/transicion-invalida.error';

const cita = (estado: EstadoCita, inicio = '2026-12-17T10:00:00Z') =>
  new Cita('CIT-1', 'CEN-01', 'PROF-01', 'B1', 3, 'PAC-001', new Date(inicio), 30, estado);

const ANTES = new Date('2026-12-16T12:00:00Z'); // faltan más de 60 min

describe('R1 · transiciones de estado de una cita', () => {
  const permitidas: Array<[EstadoCita, EstadoCita]> = [
    ['agendada', 'confirmada'],
    ['agendada', 'cancelada'],
    ['agendada', 'no_asistio'],
    ['confirmada', 'llego'],
    ['confirmada', 'cancelada'],
    ['confirmada', 'no_asistio'],
    ['llego', 'atendida'],
  ];

  it.each(permitidas)('%s → %s se acepta', (desde, hacia) => {
    expect(cita(desde).transicionarA(hacia, ANTES).cita.estado).toBe(hacia);
  });

  // Todas las combinaciones desde×hacia que no están en la lista deben rechazarse
  const rechazadas = ESTADOS_CITA.flatMap((d) => ESTADOS_CITA.map((h) => [d, h] as [EstadoCita, EstadoCita])).filter(
    ([d, h]) => !permitidas.some(([pd, ph]) => pd === d && ph === h),
  );

  it.each(rechazadas)('%s → %s se rechaza', (desde, hacia) => {
    expect(() => cita(desde).transicionarA(hacia, ANTES)).toThrow(TransicionInvalidaError);
  });

  it('CA4: una cita atendida no puede marcarse no_asistio', () => {
    expect(() => cita('atendida').transicionarA('no_asistio', ANTES)).toThrow(TransicionInvalidaError);
  });

  it('el error indica qué transiciones sí se permiten', () => {
    expect.assertions(1);
    try {
      cita('llego').transicionarA('cancelada', ANTES);
    } catch (e) {
      expect((e as TransicionInvalidaError).details.permitidas).toEqual(['atendida']);
    }
  });

  it('no muta la cita original', () => {
    const original = cita('agendada');
    original.transicionarA('confirmada', ANTES);
    expect(original.estado).toBe('agendada');
  });
});

describe('R2 · cupo liberado por cancelación', () => {
  const inicio = '2026-12-17T10:00:00Z';

  it('libera con 60 minutos o más de anticipación (límite exacto incluido)', () => {
    expect(cita('confirmada', inicio).transicionarA('cancelada', new Date('2026-12-17T09:00:00Z')).liberaCupo).toBe(true);
    expect(cita('agendada', inicio).transicionarA('cancelada', new Date('2026-12-16T12:00:00Z')).liberaCupo).toBe(true);
  });

  it('CA3: cancelada 30 minutos antes de su hora, el cupo no se ofrece', () => {
    expect(cita('confirmada', inicio).transicionarA('cancelada', new Date('2026-12-17T09:30:00Z')).liberaCupo).toBe(false);
  });

  it('59 minutos antes no libera', () => {
    expect(cita('confirmada', inicio).transicionarA('cancelada', new Date('2026-12-17T09:01:00Z')).liberaCupo).toBe(false);
  });

  it('un no_asistio nunca libera cupo', () => {
    expect(cita('confirmada', inicio).transicionarA('no_asistio', ANTES).liberaCupo).toBe(false);
  });

  it('otros cambios de estado no liberan cupo', () => {
    expect(cita('agendada', inicio).transicionarA('confirmada', ANTES).liberaCupo).toBe(false);
  });
});
