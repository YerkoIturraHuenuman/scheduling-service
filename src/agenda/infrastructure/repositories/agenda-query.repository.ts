import { Injectable } from '@nestjs/common';
import { addDays } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { CitaDelDia } from '../../domain/entities/cita-del-dia.entity';
import { AgendaQueryPort } from '../../domain/ports/agenda-query.port';

@Injectable()
export class AgendaQueryRepository extends AgendaQueryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async citasDelDia(centroId: string, fecha: string, profesionalId?: string): Promise<CitaDelDia[]> {
    // rango semiabierto [fecha, fecha+1d): usa el índice (centro_id, inicio)
    const desde = new Date(`${fecha}T00:00:00Z`);
    const filas = await this.db.client.cita.findMany({
      where: { centroId, inicio: { gte: desde, lt: addDays(desde, 1) }, ...(profesionalId && { profesionalId }) },
      include: {
        profesional: { select: { nombre: true } },
        especialidad: { select: { nombre: true } },
        consultaClinica: { select: { nombre: true } },
      },
      orderBy: [{ box: 'asc' }, { inicio: 'asc' }, { id: 'asc' }],
    });
    return filas.map((c) => ({
      id: c.id,
      profesionalId: c.profesionalId,
      profesionalNombre: c.profesional.nombre,
      box: c.box,
      especialidadCodigo: c.especialidadCodigo,
      especialidadNombre: c.especialidad.nombre,
      tipoConsultaCodigo: c.tipoConsultaCodigo,
      tipoConsultaNombre: c.consultaClinica.nombre,
      pacienteId: c.pacienteId,
      tipoIdentificador: c.tipoIdentificador,
      inicio: c.inicio,
      fin: c.fin!,
      duracionMin: c.duracionMin,
      estado: c.estado as CitaDelDia['estado'],
      origen: c.origen as CitaDelDia['origen'],
    }));
  }
}
