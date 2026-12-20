import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import type { Cupo as FilaCupo } from '@/shared/infrastructure/database/prisma/generated/client';
import { Cupo, NuevoCupo } from '../../domain/entities/cupo.entity';
import { CuposRepositoryPort } from '../../domain/ports/cupos-repository.port';

const mapear = (r: FilaCupo): Cupo => ({
  id: Number(r.id),
  citaId: r.citaId,
  centroId: r.centroId,
  profesionalId: r.profesionalId,
  box: r.box,
  especialidadCodigo: r.especialidadCodigo,
  inicio: r.inicio,
  fin: r.fin,
  estado: r.estado as Cupo['estado'],
  liberadoEn: r.liberadoEn,
  liberadoPor: r.liberadoPor,
});

@Injectable()
export class CuposRepository extends CuposRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async obtenerParaActualizar(cupoId: number): Promise<Cupo | null> {
    // SERIALIZABLE: dos secretarias no recuperan el mismo cupo a la vez (la base aborta una y se repite).
    const fila = await this.db.client.cupo.findUnique({ where: { id: BigInt(cupoId) } });
    return fila ? mapear(fila) : null;
  }

  async marcarRecuperado(cupoId: number, citaId: string, en: Date): Promise<void> {
    await this.db.client.cupo.update({
      where: { id: BigInt(cupoId) },
      data: { estado: 'recuperado', citaRecuperadaId: citaId, recuperadoEn: en },
    });
  }

  async crear(cupo: NuevoCupo, liberadoEn: Date, liberadoPor: string): Promise<Cupo> {
    const fila = await this.db.client.cupo.create({
      data: {
        citaId: cupo.citaId,
        centroId: cupo.centroId,
        profesionalId: cupo.profesionalId,
        box: cupo.box,
        especialidadCodigo: cupo.especialidadCodigo,
        inicio: cupo.inicio,
        fin: cupo.fin,
        liberadoEn,
        liberadoPor,
      },
    });
    return mapear(fila);
  }
}
