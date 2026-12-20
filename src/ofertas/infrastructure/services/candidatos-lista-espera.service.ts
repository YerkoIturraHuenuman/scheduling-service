import { Injectable } from '@nestjs/common';
import { BuscarCandidatosParaCupoUseCase } from '@/lista-espera/application/use-cases/buscar-candidatos-para-cupo.use-case';
import { CupoParaOferta } from '../../domain/entities/cupo-para-oferta.entity';
import { CandidatosDeCupo } from '../../domain/entities/candidato-oferta.entity';
import { CandidatosPort } from '../../domain/ports/candidatos.port';

/** Adaptador hacia el módulo lista-espera: solo usa su caso de uso público, no su base de datos. */
@Injectable()
export class CandidatosListaEsperaService extends CandidatosPort {
  constructor(private readonly buscarCandidatos: BuscarCandidatosParaCupoUseCase) {
    super();
  }

  async buscar(
    cupo: CupoParaOferta,
    opciones: { excluirPacienteIds: string[]; limite?: number },
  ): Promise<CandidatosDeCupo> {
    const r = await this.buscarCandidatos.execute({
      centroId: cupo.centroId,
      especialidadCodigo: cupo.especialidadCodigo,
      inicio: cupo.inicio,
      fin: cupo.fin,
      excluirPacienteIds: opciones.excluirPacienteIds,
      limite: opciones.limite,
    });
    return {
      totalElegibles: r.totalElegibles,
      candidatos: r.candidatos.map((c) => ({
        posicion: c.posicion,
        listaEsperaId: c.id,
        pacienteId: c.pacienteId,
        tipoIdentificador: c.tipoIdentificador,
        prioridad: c.prioridad,
        fechaIngreso: c.fechaIngreso,
        motivo: c.motivo,
      })),
      omitidos: r.omitidos,
    };
  }
}
