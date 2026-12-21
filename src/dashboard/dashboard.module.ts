import { Module } from '@nestjs/common';
import { ListOffersHistoryUseCase } from './application/use-cases/list-offers-history.use-case';
import { ListLostAppointmentsUseCase } from './application/use-cases/list-lost-appointments.use-case';
import { GetDashboardSummaryUseCase } from './application/use-cases/get-dashboard-summary.use-case';
import { DashboardQueryPort } from './domain/ports/dashboard-query.port';
import { DashboardController } from './infrastructure/controllers/dashboard.controller';
import { DashboardQueryRepository } from './infrastructure/repositories/dashboard-query.repository';

@Module({
  controllers: [DashboardController],
  providers: [
    GetDashboardSummaryUseCase,
    ListOffersHistoryUseCase,
    ListLostAppointmentsUseCase,
    { provide: DashboardQueryPort, useClass: DashboardQueryRepository },
  ],
})
export class DashboardModule {}
