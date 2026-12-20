import { esRiesgoDeInasistencia, ventanaDeRiesgo } from './riesgo-inasistencia';

describe('R7 · riesgo de inasistencia', () => {
  it('marca riesgo desde 2 inasistencias', () => {
    expect(esRiesgoDeInasistencia(0)).toBe(false);
    expect(esRiesgoDeInasistencia(1)).toBe(false);
    expect(esRiesgoDeInasistencia(2)).toBe(true);
    expect(esRiesgoDeInasistencia(5)).toBe(true);
  });

  it('la ventana son los 90 días hasta la fecha de referencia, ambos extremos incluidos', () => {
    const ref = new Date('2026-12-16T12:00:00Z');
    expect(ventanaDeRiesgo(ref)).toEqual({ desde: '2026-09-17', hasta: '2026-12-16' });
  });

  it('CA5: PAC-052 con inasistencias el 05-10 y el 20-11 cae dentro de la ventana de la referencia 16-12', () => {
    const { desde, hasta } = ventanaDeRiesgo(new Date('2026-12-16T12:00:00Z'));
    const dentro = ['2026-10-05', '2026-11-20'].filter((f) => f >= desde && f <= hasta);
    expect(esRiesgoDeInasistencia(dentro.length)).toBe(true);
  });
});
