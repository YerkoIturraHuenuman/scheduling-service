import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { Prisma } from '@/shared/infrastructure/database/prisma/generated/client';
import { NuevaOferta, Oferta, RespuestaRegistrable } from '../../domain/entities/oferta.entity';
import { OfertasRepositoryPort } from '../../domain/ports/ofertas-repository.port';

const INCLUIR = { listaEspera: { select: { tipoIdentificador: true } } } satisfies Prisma.OfertaInclude;

const mapear = (o: Prisma.OfertaGetPayload<{ include: typeof INCLUIR }>): Oferta => ({
  id: Number(o.id),
  cupoId: Number(o.cupoId),
  pacienteId: o.pacienteId,
  tipoIdentificador: o.listaEspera.tipoIdentificador,
  listaEsperaId: Number(o.listaEsperaId),
  orden: o.orden,
  motivo: o.motivo,
  respuesta: o.respuesta as Oferta['respuesta'],
  ofrecidaEn: o.ofrecidaEn,
  ofrecidaPor: o.ofrecidaPor,
  respondidaEn: o.respondidaEn,
  respondidaPor: o.respondidaPor,
});

@Injectable()
export class OfertasRepository extends OfertasRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async crear(oferta: NuevaOferta, ofrecidaEn: Date, ofrecidaPor: string): Promise<Oferta> {
    const creada = await this.db.client.oferta.create({
      data: {
        cupoId: BigInt(oferta.cupoId),
        pacienteId: oferta.pacienteId,
        listaEsperaId: BigInt(oferta.listaEsperaId),
        orden: oferta.orden,
        motivo: oferta.motivo,
        ofrecidaEn,
        ofrecidaPor,
      },
      include: INCLUIR,
    });
    return mapear(creada);
  }

  async obtener(ofertaId: number): Promise<Oferta | null> {
    const fila = await this.db.client.oferta.findUnique({ where: { id: BigInt(ofertaId) }, include: INCLUIR });
    return fila ? mapear(fila) : null;
  }

  async obtenerParaActualizar(ofertaId: number): Promise<Oferta | null> {
    // SERIALIZABLE: dos respuestas simultáneas a la misma oferta no pasan a la vez (se repite la perdedora)
    return this.obtener(ofertaId);
  }

  async registrarRespuesta(ofertaId: number, respuesta: RespuestaRegistrable, en: Date, por: string): Promise<Oferta> {
    // `respuesta = 'pendiente'` en el WHERE: una oferta ya respondida no se vuelve a tocar (R5, y lo refuerza un trigger).
    await this.db.client.oferta.updateMany({
      where: { id: BigInt(ofertaId), respuesta: 'pendiente' },
      data: { respuesta, respondidaEn: en, respondidaPor: por },
    });
    return (await this.obtener(ofertaId))!;
  }

  async listarPorCupo(cupoId: number): Promise<Oferta[]> {
    const filas = await this.db.client.oferta.findMany({
      where: { cupoId: BigInt(cupoId) },
      include: INCLUIR,
      orderBy: { orden: 'asc' },
    });
    return filas.map(mapear);
  }

  async obtenerPendienteDeCupo(cupoId: number): Promise<Oferta | null> {
    const fila = await this.db.client.oferta.findFirst({
      where: { cupoId: BigInt(cupoId), respuesta: 'pendiente' },
      include: INCLUIR,
    });
    return fila ? mapear(fila) : null;
  }

  async pacientesYaOfrecidos(cupoId: number): Promise<string[]> {
    const filas = await this.db.client.oferta.findMany({ where: { cupoId: BigInt(cupoId) }, select: { pacienteId: true } });
    return filas.map((f) => f.pacienteId);
  }

  async siguienteOrden(cupoId: number): Promise<number> {
    const { _max } = await this.db.client.oferta.aggregate({ where: { cupoId: BigInt(cupoId) }, _max: { orden: true } });
    return (_max.orden ?? 0) + 1;
  }
}
