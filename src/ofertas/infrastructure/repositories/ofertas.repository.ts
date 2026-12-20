import { Injectable } from '@nestjs/common';
import { toSqlTimestamp } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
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
    const r = await this.db.queryOne(
      `INSERT INTO ofertas (cupo_id, paciente_id, lista_espera_id, orden, motivo, ofrecida_en, ofrecida_por)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [oferta.cupoId, oferta.pacienteId, oferta.listaEsperaId, oferta.orden, oferta.motivo, toSqlTimestamp(ofrecidaEn), ofrecidaPor],
    );
    return (await this.obtener(r!.id))!;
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
    await this.db.query(
      `WITH u AS (UPDATE ofertas SET respuesta = $2, respondida_en = $3, respondida_por = $4
                   WHERE id = $1 AND respuesta = 'pendiente' RETURNING id)
       SELECT id FROM u`,
      [ofertaId, respuesta, toSqlTimestamp(en), por],
    );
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
    const rows = await this.db.query(`SELECT paciente_id FROM ofertas WHERE cupo_id = $1`, [cupoId]);
    return rows.map((r) => r.paciente_id as string);
  }

  async siguienteOrden(cupoId: number): Promise<number> {
    const r = await this.db.queryOne(`SELECT coalesce(max(orden), 0) + 1 AS n FROM ofertas WHERE cupo_id = $1`, [cupoId]);
    return Number(r!.n);
  }
}
