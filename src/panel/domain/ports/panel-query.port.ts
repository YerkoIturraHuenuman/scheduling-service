import { OfertaHistorial, ResumenPanel } from '../entities/resumen-panel.entity';

export interface FiltroPanel {
  centroId: string;
  /** AAAA-MM-DD, incluido */
  desde: string;
  /** AAAA-MM-DD, incluido */
  hasta: string;
}

export abstract class PanelQueryPort {
  abstract resumen(filtro: FiltroPanel, ahora: Date): Promise<ResumenPanel>;
  abstract historialOfertas(
    filtro: FiltroPanel & { respuesta?: string },
    limite: number,
    desplazamiento: number,
  ): Promise<{ items: OfertaHistorial[]; total: number }>;
}
