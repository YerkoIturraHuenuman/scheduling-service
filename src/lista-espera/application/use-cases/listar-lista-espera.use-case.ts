import { Injectable } from '@nestjs/common';
import { PageDto } from '@/shared/application/dto/page.dto';
import { EntradaListaEspera } from '../../domain/entities/entrada-lista-espera';
import { ListaEsperaRepositoryPort } from '../../domain/ports/lista-espera-repository.port';
import { ListarListaEsperaQuery } from '../dto/listar-lista-espera.dto';

@Injectable()
export class ListarListaEsperaUseCase {
  constructor(private readonly listaEspera: ListaEsperaRepositoryPort) {}

  /** Lista paginada en el orden de R3. La paginación y el orden los hace la base. */
  async execute(q: ListarListaEsperaQuery): Promise<PageDto<EntradaListaEspera>> {
    const pageSize = q.pageSize ?? 25;
    const page = q.page ?? 1;
    const { items, total } = await this.listaEspera.listar(
      { centroId: q.centroId, especialidadCodigo: q.especialidadCodigo },
      pageSize,
      (page - 1) * pageSize,
    );
    return { items, total, page, pageSize };
  }
}
