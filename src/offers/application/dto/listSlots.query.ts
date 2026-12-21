import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ListSlotsQuery {
  @IsString()
  @MaxLength(20)
  centerId: string;

  @IsOptional()
  @IsIn(['open', 'recovered'])
  status?: 'open' | 'recovered';
}
