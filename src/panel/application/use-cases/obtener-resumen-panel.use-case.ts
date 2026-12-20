import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { PanelQueryPort } from '../../domain/ports/panel-query.port';
import { PanelQuery, ResumenPanelDto } from '../dto/panel.dto';

@Injectable()
export class ObtenerResumenPanelUseCase {
  constructor(
    private readonly panel: PanelQueryPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(q: PanelQuery): Promise<ResumenPanelDto> {
    const ahora = this.clock.now();
    const resumen = await this.panel.resumen({ centroId: q.centroId, desde: q.desde, hasta: q.hasta }, ahora);
    return { centroId: q.centroId, periodo: { desde: q.desde, hasta: q.hasta }, fechaReferencia: toLocalIso(ahora), ...resumen };
  }
}
