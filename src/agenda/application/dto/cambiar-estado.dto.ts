import { IsIn, IsString, MaxLength } from 'class-validator';
import { ESTADOS_CITA, EstadoCita } from '../../domain/entities/cita.entity';

export class CambiarEstadoBody {
  @IsIn(ESTADOS_CITA as unknown as string[], { message: `estado debe ser uno de: ${ESTADOS_CITA.join(', ')}` })
  estado: EstadoCita;

  /** Quién registra el cambio (sin login real: se elige de la lista de usuarios). */
  @IsString()
  @MaxLength(20)
  usuarioId: string;
}

export interface CupoLiberadoDto {
  id: number;
  citaId: string;
  centroId: string;
  especialidadCodigo: number;
  inicio: string;
  fin: string;
  estado: 'abierto' | 'recuperado';
}

export interface CambioDeEstadoDto {
  cita: { id: string; estadoAnterior: EstadoCita; estado: EstadoCita; inicio: string };
  /** Presente solo si la cancelación liberó un cupo (R2). */
  cupoLiberado: CupoLiberadoDto | null;
}
