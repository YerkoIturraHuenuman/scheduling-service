import { Injectable } from '@nestjs/common';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { UnitOfWorkPort } from '@/shared/application/ports/unit-of-work.port';
import { CupoParaOferta, cupoEsOfertable } from '../../domain/entities/cupo-para-oferta.entity';
import { Oferta } from '../../domain/entities/oferta.entity';
import { CupoNoDisponibleError } from '../../domain/errors/cupo-no-disponible.error';
import { CupoNoEncontradoError } from '../../domain/errors/cupo-no-encontrado.error';
import { OfertaPendienteError, SinCandidatosError } from '../../domain/errors/oferta-errors';
import { CandidatosPort } from '../../domain/ports/candidatos.port';
import { CuposLecturaPort } from '../../domain/ports/cupos-lectura.port';
import { OfertasRepositoryPort } from '../../domain/ports/ofertas-repository.port';
import { aOfertaDto, OfertaDto, OfrecerCupoBody } from '../dto/oferta.dto';

@Injectable()
export class OfrecerCupoUseCase {
  constructor(
    private readonly cupos: CuposLecturaPort,
    private readonly ofertas: OfertasRepositoryPort,
    private readonly candidatos: CandidatosPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly clock: ClockPort,
  ) {}

  /** Ofrece el cupo a la primera persona elegible que aún no lo ha recibido. */
  async execute(cupoId: number, body: OfrecerCupoBody): Promise<OfertaDto> {
    return this.unitOfWork.run(async () => {
      const cupo = await this.cupos.obtenerParaActualizar(cupoId);
      if (!cupo) throw new CupoNoEncontradoError(cupoId);

      const ahora = this.clock.now();
      if (!cupoEsOfertable(cupo, ahora)) {
        throw new CupoNoDisponibleError(cupo.id, cupo.estado === 'recuperado' ? 'recuperado' : 'vencido');
      }
      const pendiente = await this.ofertas.obtenerPendienteDeCupo(cupo.id);
      if (pendiente) throw new OfertaPendienteError(cupo.id, pendiente.pacienteId);

      const oferta = await this.ofrecerAlSiguiente(cupo, body.usuarioId, ahora);
      if (!oferta) throw new SinCandidatosError(cupo.id);
      return aOfertaDto(oferta);
    });
  }

  /** Uso interno de los casos de uso de ofertas. Debe llamarse con el cupo bloqueado, dentro de una transacción. */
  async ofrecerAlSiguiente(cupo: CupoParaOferta, usuarioId: string, ahora: Date): Promise<Oferta | null> {
    const yaOfrecidos = await this.ofertas.pacientesYaOfrecidos(cupo.id);
    const { candidatos } = await this.candidatos.buscar(cupo, { excluirPacienteIds: yaOfrecidos, limite: 1 });
    const primero = candidatos[0];
    if (!primero) return null;

    const orden = await this.ofertas.siguienteOrden(cupo.id);
    return this.ofertas.crear(
      { cupoId: cupo.id, pacienteId: primero.pacienteId, listaEsperaId: primero.listaEsperaId, orden, motivo: primero.motivo },
      ahora,
      usuarioId,
    );
  }
}
