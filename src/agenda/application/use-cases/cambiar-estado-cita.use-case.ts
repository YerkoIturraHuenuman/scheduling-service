import { Injectable } from '@nestjs/common';
import { toLocalIso } from '@/shared/application/dto/local-time';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { UnitOfWorkPort } from '@/shared/application/ports/unit-of-work.port';
import { cupoDesdeCita } from '../../domain/entities/cupo.entity';
import { CitaNoEncontradaError } from '../../domain/errors/cita-no-encontrada.error';
import { CitasRepositoryPort } from '../../domain/ports/citas-repository.port';
import { CuposRepositoryPort } from '../../domain/ports/cupos-repository.port';
import { CambiarEstadoBody, CambioDeEstadoDto } from '../dto/cambiar-estado.dto';

@Injectable()
export class CambiarEstadoCitaUseCase {
  constructor(
    private readonly citas: CitasRepositoryPort,
    private readonly cupos: CuposRepositoryPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(citaId: string, body: CambiarEstadoBody): Promise<CambioDeEstadoDto> {
    return this.unitOfWork.run(async () => {
      const actual = await this.citas.obtenerParaActualizar(citaId);
      if (!actual) throw new CitaNoEncontradaError(citaId);

      const ahora = this.clock.now();
      const { cita, liberaCupo } = actual.transicionarA(body.estado, ahora); // R1 y R2
      await this.citas.guardarTransicion(cita, actual.estado, body.usuarioId, ahora);

      const cupo = liberaCupo ? await this.cupos.crear(cupoDesdeCita(cita), ahora, body.usuarioId) : null;

      return {
        cita: {
          id: cita.id,
          estadoAnterior: actual.estado,
          estado: cita.estado,
          inicio: toLocalIso(cita.inicio),
        },
        cupoLiberado: cupo && {
          id: cupo.id,
          citaId: cupo.citaId,
          centroId: cupo.centroId,
          especialidadCodigo: cupo.especialidadCodigo,
          inicio: toLocalIso(cupo.inicio),
          fin: toLocalIso(cupo.fin),
          estado: cupo.estado,
        },
      };
    });
  }
}
