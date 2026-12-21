import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ListWaitlistQuery } from '../../application/dto/list-waitlist.dto';
import { ListWaitlistUseCase } from '../../application/use-cases/list-waitlist.use-case';

@ApiTags('waitlist')
@Controller('waitlist')
export class WaitlistController {
  constructor(private readonly list: ListWaitlistUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Paginated waitlist, in R3 order (clinical priority, then seniority)' })
  get(@Query() query: ListWaitlistQuery) {
    return this.list.execute(query);
  }
}
