import { IsIn, IsString, MaxLength } from 'class-validator';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { Oferta, RESPUESTAS_REGISTRABLES, RespuestaOferta, RespuestaRegistrable } from '../../domain/entities/oferta.entity';
import { CupoDto } from './cupo.dto';

export class OfrecerCupoBody {
  /** Quién ofrece (sin login real: se elige de la lista de usuarios). */
  @IsString()
  @MaxLength(20)
  usuarioId: string;
}

export class RegistrarRespuestaBody {
  @IsIn(RESPUESTAS_REGISTRABLES as unknown as string[], {
    message: `respuesta debe ser una de: ${RESPUESTAS_REGISTRABLES.join(', ')}`,
  })
  respuesta: RespuestaRegistrable;

  @IsString()
  @MaxLength(20)
  usuarioId: string;
}

export interface OfertaDto {
  id: number;
  cupoId: number;
  orden: number;
  pacienteId: string;
  motivo: string;
  respuesta: RespuestaOferta;
  ofrecidaEn: string;
  ofrecidaPor: string;
  respondidaEn: string | null;
  respondidaPor: string | null;
}

export function aOfertaDto(o: Oferta): OfertaDto {
  return {
    id: o.id,
    cupoId: o.cupoId,
    orden: o.orden,
    pacienteId: o.pacienteId,
    motivo: o.motivo,
    respuesta: o.respuesta,
    ofrecidaEn: toLocalIso(o.ofrecidaEn),
    ofrecidaPor: o.ofrecidaPor,
    respondidaEn: o.respondidaEn && toLocalIso(o.respondidaEn),
    respondidaPor: o.respondidaPor,
  };
}

export interface RespuestaRegistradaDto {
  oferta: OfertaDto;
  /** Si rechazó o no contestó (R5): la oferta que se creó para la siguiente persona, o null si ya no quedan. */
  siguienteOferta: OfertaDto | null;
  sinMasCandidatos: boolean;
  /** Si aceptó: la cita creada en el horario del cupo. */
  citaCreada: { id: string } | null;
  cupo: CupoDto;
}
