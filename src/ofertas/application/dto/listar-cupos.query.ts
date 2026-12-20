import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ListarCuposQuery {
  @IsString()
  @MaxLength(20)
  centroId: string;

  @IsOptional()
  @IsIn(['abierto', 'recuperado'])
  estado?: 'abierto' | 'recuperado';
}
