import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DailyScheduleDto } from '../../application/dto/daily-schedule.dto';
import { GetScheduleQuery } from '../../application/dto/get-schedule.query';
import { GetDailyScheduleUseCase } from '../../application/use-cases/get-daily-schedule.use-case';

@ApiTags('schedule')
@Controller('schedule')
export class ScheduleController {
  constructor(private readonly getSchedule: GetDailyScheduleUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Daily schedule by professional and room, with each appointment\'s status and risk mark (R7)' })
  get(@Query() query: GetScheduleQuery): Promise<DailyScheduleDto> {
    return this.getSchedule.execute(query);
  }
}
