import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PRIORITY_BY_SOURCE } from '@/shared/infrastructure/database/prisma/seeders/constants/source-values';
import { explainPosition, sortWaitlist } from './waitlist-entry';

const e = (patientId: string, priority: 'High' | 'Medium' | 'Low', entryDate: string) => ({ patientId, priority, entryDate });

describe('R3 · waitlist order', () => {
  it('CA1: PAC-014 (High, 01-12), PAC-022 (High, 28-11) and PAC-031 (Medium, 20-11) → PAC-022 first', () => {
    const order = sortWaitlist([e('PAC-014', 'High', '2026-12-01'), e('PAC-022', 'High', '2026-11-28'), e('PAC-031', 'Medium', '2026-11-20')]);
    expect(order.map((x) => x.patientId)).toEqual(['PAC-022', 'PAC-014', 'PAC-031']);
  });

  it('uses the ejemplos_aceptacion.json file from the package (CA1)', () => {
    const json = JSON.parse(readFileSync(join(process.cwd(), 'data/ejemplos_aceptacion.json'), 'utf8'));
    const entries = json.CA1.lista_espera.map((x: any) => e(x.paciente_id, PRIORITY_BY_SOURCE[x.prioridad] as 'High' | 'Medium' | 'Low', x.fecha_ingreso));
    expect(sortWaitlist(entries).map((x) => x.patientId)).toEqual(json.CA1.esperado_orden);
  });

  it('clinical priority outranks seniority: a very old Low goes after a recent High', () => {
    const order = sortWaitlist([e('A', 'Low', '2020-01-01'), e('B', 'High', '2026-12-15'), e('C', 'Medium', '2020-01-01')]);
    expect(order.map((x) => x.patientId)).toEqual(['B', 'C', 'A']);
  });

  it('with equal priority and date, ties are broken by patient so the order is stable', () => {
    const order = sortWaitlist([e('PAC-2', 'High', '2026-11-01'), e('PAC-1', 'High', '2026-11-01')]);
    expect(order.map((x) => x.patientId)).toEqual(['PAC-1', 'PAC-2']);
  });

  it('does not modify the original list', () => {
    const original = [e('B', 'Low', '2026-01-01'), e('A', 'High', '2026-01-01')];
    sortWaitlist(original);
    expect(original[0].patientId).toBe('B');
  });

  it('explains the position in plain language', () => {
    expect(explainPosition({ priority: 'High', entryDate: '2026-11-28' }, 1, 9)).toContain('en espera desde 28-11-2026');
    expect(explainPosition({ priority: 'Medium', entryDate: '2026-11-20' }, 3, 9)).toContain('va 3.º de 9 elegibles');
  });
});
