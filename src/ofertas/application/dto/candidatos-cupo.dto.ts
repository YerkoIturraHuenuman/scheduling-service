import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { CandidatosDeCupo } from '../../domain/entities/candidato-oferta.entity';
import { CupoDto } from './cupo.dto';

export class CandidatosQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limite?: number;
}

export interface CandidatosCupoDto extends CandidatosDeCupo {
  cupo: CupoDto;
}
