import { Injectable } from '@nestjs/common';
import { ListaEsperaRepositoryPort } from '../../domain/ports/lista-espera-repository.port';

/** API pública del módulo: quien consiguió hora deja de estar en espera activa. */
@Injectable()
export class RetirarDeListaEsperaUseCase {
  constructor(private readonly listaEspera: ListaEsperaRepositoryPort) {}

  execute(input: { pacienteId: string; centroId: string; especialidadCodigo: number }): Promise<void> {
    return this.listaEspera.marcarAsignada(input.pacienteId, input.centroId, input.especialidadCodigo);
  }
}
