import type { Priority } from '../entities/waitlist-entry';

export const PRIORITY_LABEL: Record<Priority, string> = { High: 'Alta', Medium: 'Media', Low: 'Baja' };

export const RANK_PRIORITY: Record<Priority, number> = { High: 1, Medium: 2, Low: 3 };
