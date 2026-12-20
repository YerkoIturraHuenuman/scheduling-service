import { Injectable } from '@nestjs/common';
import { DbService } from '@/shared/infrastructure/database/typeorm/db.service';
import { CupoParaOferta } from '../../domain/entities/cupo-para-oferta.entity';
import { CuposLecturaPort } from '../../domain/ports/cupos-lectura.port';

const SELECT = `
  SELECT cu.id, cu.cita_id, cu.centro_id, cu.profesional_id, p.nombre AS profesional_nombre, cu.box,
         cu.especialidad_codigo, e.nombre AS especialidad_nombre, cu.inicio, cu.fin, cu.estado, cu.liberado_en,
         (SELECT count(*) FROM ofertas o WHERE o.cupo_id = cu.id) AS ofertas_total,
         (SELECT json_build_object('id', o.id, 'pacienteId', o.paciente_id)
            FROM ofertas o WHERE o.cupo_id = cu.id AND o.respuesta = 'pendiente') AS oferta_pendiente
    FROM cupos cu
    JOIN profesionales p ON p.id = cu.profesional_id
    JOIN especialidades e ON e.codigo = cu.especialidad_codigo`;

const mapear = (r: Record<string, any>): CupoParaOferta => ({
  id: r.id,
  citaId: r.cita_id,
  centroId: r.centro_id,
  profesionalId: r.profesional_id,
  profesionalNombre: r.profesional_nombre,
  box: r.box,
  especialidadCodigo: r.especialidad_codigo,
  especialidadNombre: r.especialidad_nombre,
  inicio: r.inicio,
  fin: r.fin,
  estado: r.estado,
  liberadoEn: r.liberado_en,
  ofertasTotal: Number(r.ofertas_total),
  ofertaPendiente: r.oferta_pendiente ?? null,
});

@Injectable()
export class CuposLecturaRepository extends CuposLecturaPort {
  constructor(private readonly db: DbService) {
    super();
  }

  async obtener(cupoId: number): Promise<CupoParaOferta | null> {
    const r = await this.db.queryOne(`${SELECT} WHERE cu.id = $1`, [cupoId]);
    return r ? mapear(r) : null;
  }

  async obtenerParaActualizar(cupoId: number): Promise<CupoParaOferta | null> {
    // FOR UPDATE no admite subconsultas agregadas en el SELECT: se bloquea la fila y luego se lee completa
    await this.db.query(`SELECT id FROM cupos WHERE id = $1 FOR UPDATE`, [cupoId]);
    return this.obtener(cupoId);
  }

  async listar(filtro: { centroId: string; estado?: 'abierto' | 'recuperado' }): Promise<CupoParaOferta[]> {
    const params: unknown[] = [filtro.centroId];
    let porEstado = '';
    if (filtro.estado) {
      params.push(filtro.estado);
      porEstado = `AND cu.estado = $2`;
    }
    const rows = await this.db.query(
      `${SELECT} WHERE cu.centro_id = $1 ${porEstado} ORDER BY cu.inicio, cu.id`,
      params,
    );
    return rows.map(mapear);
  }
}
