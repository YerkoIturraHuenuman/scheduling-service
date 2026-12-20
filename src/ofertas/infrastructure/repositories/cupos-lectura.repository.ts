import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { Prisma } from '@/shared/infrastructure/database/prisma/generated/client';
import { CupoParaOferta } from '../../domain/entities/cupo-para-oferta.entity';
import { CuposLecturaPort } from '../../domain/ports/cupos-lectura.port';

const INCLUIR = {
  profesional: { select: { nombre: true } },
  especialidad: { select: { nombre: true } },
  ofertas: { where: { respuesta: 'pendiente' }, select: { id: true, pacienteId: true } },
  _count: { select: { ofertas: true } },
} satisfies Prisma.CupoInclude;

const mapear = (c: Prisma.CupoGetPayload<{ include: typeof INCLUIR }>): CupoParaOferta => ({
  id: Number(c.id),
  citaId: c.citaId,
  centroId: c.centroId,
  profesionalId: c.profesionalId,
  profesionalNombre: c.profesional.nombre,
  box: c.box,
  especialidadCodigo: c.especialidadCodigo,
  especialidadNombre: c.especialidad.nombre,
  inicio: c.inicio,
  fin: c.fin,
  estado: c.estado as CupoParaOferta['estado'],
  liberadoEn: c.liberadoEn,
  ofertasTotal: c._count.ofertas,
  // a lo más una pendiente por cupo (índice único parcial)
  ofertaPendiente: c.ofertas[0] ? { id: Number(c.ofertas[0].id), pacienteId: c.ofertas[0].pacienteId } : null,
});

@Injectable()
export class CuposLecturaRepository extends CuposLecturaPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async obtener(cupoId: number): Promise<CupoParaOferta | null> {
    const fila = await this.db.client.cupo.findUnique({ where: { id: BigInt(cupoId) }, include: INCLUIR });
    return fila ? mapear(fila) : null;
  }

  async obtenerParaActualizar(cupoId: number): Promise<CupoParaOferta | null> {
    // SERIALIZABLE: si otra secretaria ofrece este cupo a la vez, la base aborta una y se repite
    return this.obtener(cupoId);
  }

  async listar(filtro: { centroId: string; estado?: 'abierto' | 'recuperado' }): Promise<CupoParaOferta[]> {
    const filas = await this.db.client.cupo.findMany({
      where: { centroId: filtro.centroId, ...(filtro.estado && { estado: filtro.estado }) },
      include: INCLUIR,
      orderBy: [{ inicio: 'asc' }, { id: 'asc' }],
    });
    return filas.map(mapear);
  }
}
