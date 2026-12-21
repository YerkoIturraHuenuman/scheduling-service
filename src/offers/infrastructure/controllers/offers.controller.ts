import { Body, Controller, HttpCode, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SessionClaims } from '@/shared/application/dto/session-claims';
import { CurrentActor } from '@/shared/infrastructure/interceptors/guards/current-actor.decorator';
import { RecordResponseBody, RecordedResponseDto } from '../../application/dto/offer.dto';
import { RecordOfferResponseUseCase } from '../../application/use-cases/record-offer-response.use-case';

@ApiTags('offers')
@Controller('offers')
export class OffersController {
  constructor(private readonly recordResponse: RecordOfferResponseUseCase) {}

  @Post(':id/response')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Records whether they accepted, rejected or did not answer. If they did not accept, the slot goes to the next person (R5).',
  })
  respond(@Param('id', ParseIntPipe) id: number, @Body() body: RecordResponseBody, @CurrentActor() actor: SessionClaims): Promise<RecordedResponseDto> {
    return this.recordResponse.execute(id, body, actor.sub);
  }
}
