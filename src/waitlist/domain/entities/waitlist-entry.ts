import { PRIORITY_LABEL, RANK_PRIORITY } from '../constants/waitlist-entry.constants';

export type Priority = 'High' | 'Medium' | 'Low';

export interface WaitlistEntry {
  id: number;
  patientId: string;
  identifierType: number;
  specialtyCode: number;
  centerId: string;
  priority: Priority;
  entryDate: string;
}

export function compareByClinicPriority(
  a: Pick<WaitlistEntry, 'priority' | 'entryDate' | 'patientId'>,
  b: Pick<WaitlistEntry, 'priority' | 'entryDate' | 'patientId'>,
): number {
  return (
    RANK_PRIORITY[a.priority] - RANK_PRIORITY[b.priority] ||
    a.entryDate.localeCompare(b.entryDate) ||
    a.patientId.localeCompare(b.patientId)
  );
}

export function sortWaitlist<T extends Pick<WaitlistEntry, 'priority' | 'entryDate' | 'patientId'>>(
  entries: readonly T[],
): T[] {
  return [...entries].sort(compareByClinicPriority);
}

export function explainPosition(
  e: Pick<WaitlistEntry, 'priority' | 'entryDate'>,
  position: number,
  totalEligible: number,
): string {
  const [y, m, d] = e.entryDate.split('-');
  const from = `${d}-${m}-${y}`;
  const detail =
    position === 1
      ? 'es la primera: mayor prioridad clínica y, a igual prioridad, la más antigua'
      : `va ${position}.º de ${totalEligible} elegibles`;
  return `Prioridad ${PRIORITY_LABEL[e.priority]}, en espera desde ${from}; ${detail}.`;
}
