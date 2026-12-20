import { Injectable } from '@nestjs/common';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { cupoEsOfertable } from '../../domain/entities/cupo-para-oferta.entity';
import { CupoNoDisponibleError } from '../../domain/errors/cupo-no-disponible.error';
import { CupoNoEncontradoError } from '../../domain/errors/cupo-no-encontrado.error';
import { CandidatosPort } from '../../domain/ports/candidatos.port';
import { CuposLecturaPort } from '../../domain/ports/cupos-lectura.port';
import { CandidatosCupoDto } from '../dto/candidatos-cupo.dto';
import { aCupoDto } from '../dto/cupo.dto';

@Injectable()
export class ObtenerCandidatosDeCupoUseCase {
  constructor(
    private readonly cupos: CuposLecturaPort,
    private readonly candidatos: CandidatosPort,
    private readonly clock: ClockPort,
  ) {}

  /** «Cuando se libera un cupo, quiero ver a quién ofrecérselo primero y por qué.» */
  async execute(cupoId: number, limite?: number): Promise<CandidatosCupoDto> {
    const cupo = await this.cupos.obtener(cupoId);
    if (!cupo) throw new CupoNoEncontradoError(cupoId);

    const ahora = this.clock.now();
    if (!cupoEsOfertable(cupo, ahora)) {
      throw new CupoNoDisponibleError(cupo.id, cupo.estado === 'recuperado' ? 'recuperado' : 'vencido');
    }

    const resultado = await this.candidatos.buscar(cupo, { excluirPacienteIds: [], limite });
    return { cupo: aCupoDto(cupo, ahora), ...resultado };
  }
}
