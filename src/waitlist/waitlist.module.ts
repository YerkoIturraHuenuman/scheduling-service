import { Module } from '@nestjs/common';
import { FindSlotCandidatesUseCase } from './application/use-cases/find-slot-candidates.use-case';
import { WithdrawFromWaitlistUseCase } from './application/use-cases/withdraw-waitlist.use-case';
import { ListWaitlistUseCase } from './application/use-cases/list-waitlist.use-case';
import { WaitlistRepositoryPort } from './domain/ports/waitlist-repository.port';
import { WaitlistController } from './infrastructure/controllers/waitlist.controller';
import { WaitlistRepository } from './infrastructure/repositories/waitlist.repository';

@Module({
  controllers: [WaitlistController],
  providers: [
    FindSlotCandidatesUseCase,
    ListWaitlistUseCase,
    WithdrawFromWaitlistUseCase,
    { provide: WaitlistRepositoryPort, useClass: WaitlistRepository },
  ],
  exports: [FindSlotCandidatesUseCase, WithdrawFromWaitlistUseCase],
})
export class WaitlistModule {}
