import { Injectable } from '@nestjs/common';
import { addDays, toLocalDate } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { HistorialAsistenciaPort } from '../../domain/ports/historial-asistencia.port';

@Injectable()
export class HistorialAsistenciaRepository extends HistorialAsistenciaPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async inasistenciasPorPaciente(
    pacienteIds: string[],
    desde: string,
    hasta: string,
  ): Promise<Map<string, number>> {
    const resultado = new Map<string, number>();
    if (pacienteIds.length === 0) return resultado;
    const inicio = new Date(`${desde}T00:00:00Z`);
    const fin = new Date(`${hasta}T00:00:00Z`);

    const [historial, agenda] = await Promise.all([
      this.db.client.historialAsistencia.findMany({
        where: { estadoFinal: 'no_asistio', pacienteId: { in: pacienteIds }, fecha: { gte: inicio, lte: fin } },
        select: { pacienteId: true, fecha: true },
      }),
      this.db.client.cita.findMany({
        where: { estado: 'no_asistio', pacienteId: { in: pacienteIds }, inicio: { gte: inicio, lt: addDays(fin, 1) } },
        select: { pacienteId: true, inicio: true },
      }),
    ]);

    // Un mismo día cuenta una sola vez aunque aparezca en el historial y en la agenda
    const dias = new Map<string, Set<string>>();
    for (const { pacienteId, fecha } of [
      ...historial,
      ...agenda.map((c) => ({ pacienteId: c.pacienteId, fecha: c.inicio })),
    ]) {
      if (!dias.has(pacienteId)) dias.set(pacienteId, new Set());
      dias.get(pacienteId)!.add(toLocalDate(fecha));
    }
    for (const [pacienteId, fechas] of dias) resultado.set(pacienteId, fechas.size);
    return resultado;
  }
}
