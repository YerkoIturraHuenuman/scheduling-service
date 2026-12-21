import { Module } from '@nestjs/common';
import { ScheduleModule } from '@/schedule/schedule.module';
import { WaitlistModule } from '@/waitlist/waitlist.module';
import { ListSlotOffersUseCase } from './application/use-cases/list-slot-offers.use-case';
import { OfferSlotUseCase } from './application/use-cases/offer-slot.use-case';
import { RecordOfferResponseUseCase } from './application/use-cases/record-offer-response.use-case';
import { ListSlotsUseCase } from './application/use-cases/list-slots.use-case';
import { GetSlotCandidatesUseCase } from './application/use-cases/get-slot-candidates.use-case';
import { OffersRepositoryPort } from './domain/ports/offers-repository.port';
import { SlotRecoveryPort } from './domain/ports/slot-recovery.port';
import { CandidatesPort } from './domain/ports/candidates.port';
import { ReadSlotsPort } from './domain/ports/read-slots.port';
import { OffersController } from './infrastructure/controllers/offers.controller';
import { SlotsController } from './infrastructure/controllers/slots.controller';
import { OffersRepository } from './infrastructure/repositories/offers.repository';
import { SlotRecoveryService } from './infrastructure/services/slot-recovery.service';
import { ReadSlotsRepository } from './infrastructure/repositories/read-slots.repository';
import { WaitlistCandidatesService } from './infrastructure/services/waitlist-candidates.service';

@Module({
  imports: [WaitlistModule, ScheduleModule],
  controllers: [SlotsController, OffersController],
  providers: [
    ListSlotsUseCase,
    GetSlotCandidatesUseCase,
    OfferSlotUseCase,
    RecordOfferResponseUseCase,
    ListSlotOffersUseCase,
    { provide: OffersRepositoryPort, useClass: OffersRepository },
    { provide: SlotRecoveryPort, useClass: SlotRecoveryService },
    { provide: ReadSlotsPort, useClass: ReadSlotsRepository },
    { provide: CandidatesPort, useClass: WaitlistCandidatesService },
  ],
})
export class OffersModule {}
