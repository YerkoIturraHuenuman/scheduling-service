import { IsISO8601, IsString, MaxLength } from 'class-validator';

export class CandidatasRecordatorioQuery {
  @IsString()
  @MaxLength(20)
  centroId: string;

  @IsISO8601({ strict: true }, { message: 'fecha debe tener formato AAAA-MM-DD' })
  fecha: string;
}

export interface CitaARecordarDto {
  citaId: string;
  pacienteId: string;
  tipoIdentificador: number;
  inicio: string;
  profesional: string;
  especialidad: string;
  box: string;
  inasistencias90d: number;
  riesgoInasistencia: boolean;
}
