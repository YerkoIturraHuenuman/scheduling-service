import { Injectable } from '@nestjs/common';
import { RecuperarCupoUseCase } from '@/agenda/application/use-cases/recuperar-cupo.use-case';
import { RetirarDeListaEsperaUseCase } from '@/lista-espera/application/use-cases/retirar-de-lista-espera.use-case';
import { RecuperacionCupoPort } from '../../domain/ports/recuperacion-cupo.port';

/** Adaptador hacia los módulos agenda y lista-espera, usando solo sus casos de uso públicos. */
@Injectable()
export class RecuperacionCupoService extends RecuperacionCupoPort {
  constructor(
    private readonly recuperarCupo: RecuperarCupoUseCase,
    private readonly retirarDeListaEspera: RetirarDeListaEsperaUseCase,
  ) {
    super();
  }

  async recuperar(d: Parameters<RecuperacionCupoPort['recuperar']>[0]): Promise<{ citaId: string }> {
    const resultado = await this.recuperarCupo.execute({
      cupoId: d.cupoId,
      pacienteId: d.pacienteId,
      tipoIdentificador: d.tipoIdentificador,
    });
    await this.retirarDeListaEspera.execute({
      pacienteId: d.pacienteId,
      centroId: d.centroId,
      especialidadCodigo: d.especialidadCodigo,
    });
    return resultado;
  }
}
