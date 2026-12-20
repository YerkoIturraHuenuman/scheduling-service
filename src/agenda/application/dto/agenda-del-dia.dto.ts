import { EstadoCita } from '../../domain/entities/cita.entity';

export interface CitaAgendaDto {
  id: string;
  inicio: string; // AAAA-MM-DDTHH:mm:ss, hora del centro
  fin: string;
  duracionMin: number;
  estado: EstadoCita;
  origen: 'agenda' | 'cupo_recuperado';
  tipoConsulta: { codigo: number; nombre: string };
  paciente: {
    id: string;
    tipoIdentificador: number;
    riesgoInasistencia: boolean;
    inasistencias90d: number;
  };
}

export interface BoxAgendaDto {
  box: string;
  profesional: { id: string; nombre: string };
  especialidad: { codigo: number; nombre: string };
  citas: CitaAgendaDto[];
}

export interface AgendaDelDiaDto {
  fecha: string;
  centroId: string;
  fechaReferencia: string;
  resumen: { total: number; porEstado: Record<string, number> };
  boxes: BoxAgendaDto[];
}
