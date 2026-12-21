import type { LostReason } from '../entities/dashboard-summary.entity';

export const REASON_LABEL: Record<LostReason, string> = {
  no_show: 'No asistió (la hora ya pasó, no libera cupo)',
  late_cancellation: 'Canceló con menos de 60 minutos de aviso (no libera cupo)',
  cancelled_no_notice_data: 'Canceló',
  released_slot_not_recovered: 'Cupo liberado que nadie ocupó',
  recovered_slot: 'Cupo liberado y recuperado desde la lista de espera',
};
