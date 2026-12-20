import { CupoParaOferta, cupoEsOfertable } from '../../domain/entities/cupo-para-oferta.entity';
import { toLocalIso } from '@/shared/application/dto/local-time';

export interface CupoDto {
  id: number;
  citaId: string;
  centroId: string;
  profesional: { id: string; nombre: string };
  box: string;
  especialidad: { codigo: number; nombre: string };
  inicio: string;
  fin: string;
  estado: 'abierto' | 'recuperado';
  /** Abierto y con la hora de inicio todavía por delante. */
  vigente: boolean;
  liberadoEn: string;
  ofertas: { total: number; pendiente: { id: number; pacienteId: string } | null };
}

export function aCupoDto(c: CupoParaOferta, ahora: Date): CupoDto {
  return {
    id: c.id,
    citaId: c.citaId,
    centroId: c.centroId,
    profesional: { id: c.profesionalId, nombre: c.profesionalNombre },
    box: c.box,
    especialidad: { codigo: c.especialidadCodigo, nombre: c.especialidadNombre },
    inicio: toLocalIso(c.inicio),
    fin: toLocalIso(c.fin),
    estado: c.estado,
    vigente: cupoEsOfertable(c, ahora),
    liberadoEn: toLocalIso(c.liberadoEn),
    ofertas: { total: c.ofertasTotal, pendiente: c.ofertaPendiente },
  };
}
