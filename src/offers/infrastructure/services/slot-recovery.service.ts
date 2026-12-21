import { Injectable } from '@nestjs/common';
import { RecoverSlotUseCase } from '@/schedule/application/use-cases/recover-slot.use-case';
import { WithdrawFromWaitlistUseCase } from '@/waitlist/application/use-cases/withdraw-waitlist.use-case';
import { SlotRecoveryPort } from '../../domain/ports/slot-recovery.port';

@Injectable()
export class SlotRecoveryService extends SlotRecoveryPort {
  constructor(
    private readonly recoverSlot: RecoverSlotUseCase,
    private readonly withdrawFromWaitlist: WithdrawFromWaitlistUseCase,
  ) {
    super();
  }

  async recover(d: Parameters<SlotRecoveryPort['recover']>[0]): Promise<{ appointmentId: string }> {
    const result = await this.recoverSlot.execute({
      slotId: d.slotId,
      patientId: d.patientId,
      identifierType: d.identifierType,
    });
    await this.withdrawFromWaitlist.execute({
      patientId: d.patientId,
      centerId: d.centerId,
      specialtyCode: d.specialtyCode,
    });
    return result;
  }
}
