import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { Candidato, Omitido } from '../../domain/entities/candidato.entity';
import { explicarPosicion } from '../../domain/entities/entrada-lista-espera';
import { ListaEsperaRepositoryPort } from '../../domain/ports/lista-espera-repository.port';
import { BuscarCandidatosInput, CandidatosResultado } from '../dto/candidatos.dto';

const LIMITE_POR_DEFECTO = 5;
const LIMITE_MAXIMO = 50;

/** A quién ofrecer un cupo: R3 (orden) y R4 (misma especialidad, mismo centro, sin otra cita a esa hora). */
@Injectable()
export class BuscarCandidatosParaCupoUseCase {
  constructor(private readonly listaEspera: ListaEsperaRepositoryPort) {}

  async execute(input: BuscarCandidatosInput): Promise<CandidatosResultado> {
    const limite = Math.min(Math.max(input.limite ?? LIMITE_POR_DEFECTO, 1), LIMITE_MAXIMO);
    const criterio = {
      centroId: input.centroId,
      especialidadCodigo: input.especialidadCodigo,
      inicio: input.inicio,
      fin: input.fin,
      excluirPacienteIds: input.excluirPacienteIds ?? [],
    };

    // En secuencia: este caso de uso corre dentro de la transacción de ofertas (una sola conexión)
    const entradas = await this.listaEspera.buscarCandidatos(criterio, limite);
    const totalElegibles = await this.listaEspera.contarElegibles(criterio);
    const conflictos = await this.listaEspera.buscarOmitidosPorConflicto(criterio, 20);

    const candidatos: Candidato[] = entradas.map((e, i) => ({
      ...e,
      posicion: i + 1,
      motivo: explicarPosicion(e, i + 1, totalElegibles),
    }));

    const omitidos: Omitido[] = conflictos.map((c) => ({
      pacienteId: c.pacienteId,
      prioridad: c.prioridad,
      fechaIngreso: c.fechaIngreso,
      motivo: `Ya tiene la cita ${c.citaId} a las ${toLocalIso(c.citaInicio).slice(11, 16)}, que se cruza con este cupo.`,
    }));

    return { candidatos, totalElegibles, omitidos };
  }
}
