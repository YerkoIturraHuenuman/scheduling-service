import { EstadoCita } from './cita.entity';

/** Fila de la agenda del día: la cita con los datos del profesional y los códigos N°231 ya resueltos. */
export interface CitaDelDia {
  id: string;
  profesionalId: string;
  profesionalNombre: string;
  box: string;
  especialidadCodigo: number;
  especialidadNombre: string;
  tipoConsultaCodigo: number;
  tipoConsultaNombre: string;
  pacienteId: string;
  tipoIdentificador: number;
  inicio: Date;
  fin: Date;
  duracionMin: number;
  estado: EstadoCita;
  origen: 'agenda' | 'cupo_recuperado';
}
