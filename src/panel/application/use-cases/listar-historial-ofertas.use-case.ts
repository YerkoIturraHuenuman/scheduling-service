import { Injectable } from '@nestjs/common';
import { PageDto } from '@/shared/application/dto/page.dto';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { PanelQueryPort } from '../../domain/ports/panel-query.port';
import { HistorialOfertasQuery, OfertaHistorialDto } from '../dto/panel.dto';

@Injectable()
export class ListarHistorialOfertasUseCase {
  constructor(private readonly panel: PanelQueryPort) {}

  async execute(q: HistorialOfertasQuery): Promise<PageDto<OfertaHistorialDto>> {
    const page = q.page ?? 1;
    const pageSize = q.pageSize ?? 20;
    const { items, total } = await this.panel.historialOfertas(
      { centroId: q.centroId, desde: q.desde, hasta: q.hasta, respuesta: q.respuesta },
      pageSize,
      (page - 1) * pageSize,
    );
    return {
      items: items.map((o) => ({
        ...o,
        ofrecidaEn: toLocalIso(o.ofrecidaEn),
        respondidaEn: o.respondidaEn && toLocalIso(o.respondidaEn),
        cupo: { ...o.cupo, inicio: toLocalIso(o.cupo.inicio) },
      })),
      total,
      page,
      pageSize,
    };
  }
}
