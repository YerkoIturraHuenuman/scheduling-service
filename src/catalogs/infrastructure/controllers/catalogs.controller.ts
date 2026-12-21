import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetNowUseCase } from '../../application/use-cases/get-now.use-case';
import { ListCentersUseCase } from '../../application/use-cases/list-centers.use-case';
import { ListSpecialtiesUseCase } from '../../application/use-cases/list-specialties.use-case';

@ApiTags('catalogs')
@Controller('catalogs')
export class CatalogsController {
  constructor(
    private readonly listCenters: ListCentersUseCase,
    private readonly listSpecialties: ListSpecialtiesUseCase,
    private readonly getNow: GetNowUseCase,
  ) {}

  @Get('centers')
  @ApiOperation({ summary: 'Centers with region and commune (N°231 codes and values)' })
  centers() {
    return this.listCenters.execute();
  }

  @Get('specialties')
  @ApiOperation({ summary: 'Specialties with their official N°231 code' })
  specialties() {
    return this.listSpecialties.execute();
  }

  @Get('now')
  @ApiOperation({ summary: 'Current center time according to the server (reference clock)' })
  now() {
    return this.getNow.execute();
  }
}
