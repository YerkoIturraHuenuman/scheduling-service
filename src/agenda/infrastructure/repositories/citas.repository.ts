import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { Cita, EstadoCita } from '../../domain/entities/cita.entity';
import { TransicionInvalidaError } from '../../domain/errors/transicion-invalida.error';
import { CitasRepositoryPort } from '../../domain/ports/citas-repository.port';

@Injectable()
export class CitasRepository extends CitasRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async obtenerParaActualizar(citaId: string): Promise<Cita | null> {
    // Bloquea la fila hasta el fin de la transacción: dos cambios de estado sobre la misma cita se ordenan.
    const bloqueada = await this.db.queryOne(`SELECT id FROM citas WHERE id = $1 FOR UPDATE`, [citaId]);
    if (!bloqueada) return null;
    const c = await this.db.client.cita.findUnique({ where: { id: citaId } });
    return c
      ? new Cita(c.id, c.centroId, c.profesionalId, c.box, c.especialidadCodigo, c.pacienteId, c.inicio, c.duracionMin, c.estado as EstadoCita)
      : null;
  }

  async guardarTransicion(cita: Cita, desde: EstadoCita, usuarioId: string, en: Date): Promise<void> {
    // La condición `estado = desde` detecta que otro proceso cambió el estado entre la lectura y la escritura.
    const { count } = await this.db.client.cita.updateMany({
      where: { id: cita.id, estado: desde },
      data: { estado: cita.estado, actualizadaEn: en },
    });
    if (count === 0) throw new TransicionInvalidaError(cita.id, desde, cita.estado, []);
    await this.db.client.citaTransicion.create({
      data: { citaId: cita.id, desde, hacia: cita.estado, usuarioId, en },
    });
  }

  async buscarCitaQueSeCruza(pacienteId: string, inicio: Date, fin: Date): Promise<string | null> {
    const c = await this.db.client.cita.findFirst({
      where: { pacienteId, estado: { not: 'cancelada' }, inicio: { lt: fin }, fin: { gt: inicio } },
      orderBy: { inicio: 'asc' },
      select: { id: true },
    });
    return c?.id ?? null;
  }

  async crearDesdeCupo(d: Parameters<CitasRepositoryPort['crearDesdeCupo']>[0]): Promise<string> {
    // R6: la restricción EXCLUDE de la tabla impide que el box esté ocupado a esa hora
    const c = await this.db.client.cita.create({
      data: {
        centroId: d.centroId,
        profesionalId: d.profesionalId,
        box: d.box,
        especialidadCodigo: d.especialidadCodigo,
        tipoConsultaCodigo: d.tipoConsultaCodigo,
        pacienteId: d.pacienteId,
        tipoIdentificador: d.tipoIdentificador,
        inicio: d.inicio,
        duracionMin: d.duracionMin,
        estado: 'agendada',
        origen: 'cupo_recuperado',
      },
      select: { id: true },
    });
    return c.id;
  }
}
