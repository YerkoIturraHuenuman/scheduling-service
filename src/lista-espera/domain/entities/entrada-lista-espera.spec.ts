import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { explicarPosicion, ordenarListaEspera } from './entrada-lista-espera';

const e = (pacienteId: string, prioridad: 'Alta' | 'Media' | 'Baja', fechaIngreso: string) => ({ pacienteId, prioridad, fechaIngreso });

describe('R3 · orden de la lista de espera', () => {
  it('CA1: PAC-014 (Alta, 01-12), PAC-022 (Alta, 28-11) y PAC-031 (Media, 20-11) → PAC-022 primero', () => {
    const orden = ordenarListaEspera([e('PAC-014', 'Alta', '2026-12-01'), e('PAC-022', 'Alta', '2026-11-28'), e('PAC-031', 'Media', '2026-11-20')]);
    expect(orden.map((x) => x.pacienteId)).toEqual(['PAC-022', 'PAC-014', 'PAC-031']);
  });

  it('usa el archivo ejemplos_aceptacion.json del paquete (CA1)', () => {
    const json = JSON.parse(readFileSync(join(process.cwd(), 'data/ejemplos_aceptacion.json'), 'utf8'));
    const entradas = json.CA1.lista_espera.map((x: any) => e(x.paciente_id, x.prioridad, x.fecha_ingreso));
    expect(ordenarListaEspera(entradas).map((x) => x.pacienteId)).toEqual(json.CA1.esperado_orden);
  });

  it('la prioridad clínica manda sobre la antigüedad: una Baja muy antigua va después de una Alta reciente', () => {
    const orden = ordenarListaEspera([e('A', 'Baja', '2020-01-01'), e('B', 'Alta', '2026-12-15'), e('C', 'Media', '2020-01-01')]);
    expect(orden.map((x) => x.pacienteId)).toEqual(['B', 'C', 'A']);
  });

  it('a igual prioridad y fecha, desempata por paciente para que el orden sea estable', () => {
    const orden = ordenarListaEspera([e('PAC-2', 'Alta', '2026-11-01'), e('PAC-1', 'Alta', '2026-11-01')]);
    expect(orden.map((x) => x.pacienteId)).toEqual(['PAC-1', 'PAC-2']);
  });

  it('no modifica la lista original', () => {
    const original = [e('B', 'Baja', '2026-01-01'), e('A', 'Alta', '2026-01-01')];
    ordenarListaEspera(original);
    expect(original[0].pacienteId).toBe('B');
  });

  it('explica la posición en lenguaje claro', () => {
    expect(explicarPosicion({ prioridad: 'Alta', fechaIngreso: '2026-11-28' }, 1, 9)).toContain('en espera desde 28-11-2026');
    expect(explicarPosicion({ prioridad: 'Media', fechaIngreso: '2026-11-20' }, 3, 9)).toContain('3.º de 9');
  });
});
