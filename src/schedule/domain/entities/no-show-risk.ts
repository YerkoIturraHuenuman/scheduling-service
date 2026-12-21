import { NO_SHOWS_THRESHOLD, DAYS_WINDOW } from '../constants/no-show-risk.constants';

export function isNoShowRisk(noShowsInWindow: number): boolean {
  return noShowsInWindow >= NO_SHOWS_THRESHOLD;
}

export function riskWindow(referenceDate: Date): { from: string; to: string } {
  const to = referenceDate.toISOString().slice(0, 10);
  const from = new Date(referenceDate.getTime() - DAYS_WINDOW * 86_400_000).toISOString().slice(0, 10);
  return { from, to };
}
