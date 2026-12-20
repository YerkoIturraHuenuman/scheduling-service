import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class ListarListaEsperaQuery {
  @IsString()
  @MaxLength(20)
  centroId: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  especialidadCodigo?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}
