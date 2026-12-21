import { Body, Controller, HttpCode, Param, Patch } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SessionClaims } from '@/shared/application/dto/session-claims';
import { CurrentActor } from '@/shared/infrastructure/interceptors/guards/current-actor.decorator';
import { ChangeStatusBody, StatusChangeDto } from '../../application/dto/change-status.dto';
import { ChangeAppointmentStatusUseCase } from '../../application/use-cases/change-appointment-status.use-case';

@ApiTags('appointments')
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly changeStatus: ChangeAppointmentStatusUseCase) {}

  @Patch(':id/status')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Records arrived, no-show or cancelled (and the other R1 steps). If the cancellation releases a slot (R2), it returns it.',
  })
  change(@Param('id') id: string, @Body() body: ChangeStatusBody, @CurrentActor() actor: SessionClaims): Promise<StatusChangeDto> {
    return this.changeStatus.execute(id, body, actor.sub);
  }
}
