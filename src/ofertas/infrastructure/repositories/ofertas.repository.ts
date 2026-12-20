import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import { NuevaOferta, Oferta, RespuestaRegistrable } from '../../domain/entities/oferta.entity';
import { OfertasRepositoryPort } from '../../domain/ports/ofertas-repository.port';

const SELECT = `
  SELECT o.id, o.cupo_id, o.paciente_id, le.tipo_identificador, o.lista_espera_id, o.orden, o.motivo,
         o.respuesta, o.ofrecida_en, o.ofrecida_por, o.respondida_en, o.respondida_por
    FROM ofertas o
    JOIN lista_espera le ON le.id = o.lista_espera_id`;

const mapear = (r: Record<string, any>): Oferta => ({
  id: r.id,
  cupoId: r.cupo_id,
  pacienteId: r.paciente_id,
  tipoIdentificador: r.tipo_identificador,
  listaEsperaId: r.lista_espera_id,
  orden: r.orden,
  motivo: r.motivo,
  respuesta: r.respuesta,
  ofrecidaEn: r.ofrecida_en,
  ofrecidaPor: r.ofrecida_por,
  respondidaEn: r.respondida_en,
  respondidaPor: r.respondida_por,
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
      select: { id: true },
    });
    return (await this.obtener(Number(creada.id)))!;
  }

  async obtener(ofertaId: number): Promise<Oferta | null> {
    const r = await this.db.queryOne(`${SELECT} WHERE o.id = $1`, [ofertaId]);
    return r ? mapear(r) : null;
  }

  async obtenerParaActualizar(ofertaId: number): Promise<Oferta | null> {
    await this.db.query(`SELECT id FROM ofertas WHERE id = $1 FOR UPDATE`, [ofertaId]);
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
    const rows = await this.db.query(`${SELECT} WHERE o.cupo_id = $1 ORDER BY o.orden`, [cupoId]);
    return rows.map(mapear);
  }

  async obtenerPendienteDeCupo(cupoId: number): Promise<Oferta | null> {
    const r = await this.db.queryOne(`${SELECT} WHERE o.cupo_id = $1 AND o.respuesta = 'pendiente'`, [cupoId]);
    return r ? mapear(r) : null;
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
