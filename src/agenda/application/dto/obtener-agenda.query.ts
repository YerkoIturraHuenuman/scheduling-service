import { IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';

export class ObtenerAgendaQuery {
  @IsISO8601({ strict: true }, { message: 'fecha debe tener formato AAAA-MM-DD' })
  fecha: string;

  @IsString()
  @MaxLength(20)
  centroId: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  profesionalId?: string;
}
