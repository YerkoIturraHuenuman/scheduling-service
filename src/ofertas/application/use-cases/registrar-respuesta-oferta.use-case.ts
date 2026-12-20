import { Injectable } from '@nestjs/common';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { UnitOfWorkPort } from '@/shared/application/ports/unit-of-work.port';
import { cupoEsOfertable } from '../../domain/entities/cupo-para-oferta.entity';
import { efectoDeRespuesta } from '../../domain/entities/oferta.entity';
import { CupoNoDisponibleError } from '../../domain/errors/cupo-no-disponible.error';
import { OfertaNoEncontradaError, OfertaYaRespondidaError } from '../../domain/errors/oferta-errors';
import { CuposLecturaPort } from '../../domain/ports/cupos-lectura.port';
import { OfertasRepositoryPort } from '../../domain/ports/ofertas-repository.port';
import { RecuperacionCupoPort } from '../../domain/ports/recuperacion-cupo.port';
import { aCupoDto } from '../dto/cupo.dto';
import { aOfertaDto, RegistrarRespuestaBody, RespuestaRegistradaDto } from '../dto/oferta.dto';
import { OfrecerCupoUseCase } from './ofrecer-cupo.use-case';

@Injectable()
export class RegistrarRespuestaOfertaUseCase {
  constructor(
    private readonly cupos: CuposLecturaPort,
    private readonly ofertas: OfertasRepositoryPort,
    private readonly recuperacion: RecuperacionCupoPort,
    private readonly ofrecerCupo: OfrecerCupoUseCase,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(ofertaId: number, body: RegistrarRespuestaBody): Promise<RespuestaRegistradaDto> {
    return this.unitOfWork.run(async () => {
      const conocida = await this.ofertas.obtener(ofertaId);
      if (!conocida) throw new OfertaNoEncontradaError(ofertaId);

      // Siempre se bloquea primero el cupo y después la oferta (mismo orden en todos los casos de uso)
      const cupo = (await this.cupos.obtenerParaActualizar(conocida.cupoId))!;
      const oferta = (await this.ofertas.obtenerParaActualizar(ofertaId))!;
      if (oferta.respuesta !== 'pendiente') throw new OfertaYaRespondidaError(oferta.id, oferta.respuesta);

      const ahora = this.clock.now();
      const efecto = efectoDeRespuesta(body.respuesta);
      let citaCreada: { id: string } | null = null;
      let siguienteOferta = null;

      if (efecto === 'recuperar_cupo') {
        if (!cupoEsOfertable(cupo, ahora)) {
          throw new CupoNoDisponibleError(cupo.id, cupo.estado === 'recuperado' ? 'recuperado' : 'vencido');
        }
      }
      const registrada = await this.ofertas.registrarRespuesta(oferta.id, body.respuesta, ahora, body.usuarioId);

      if (efecto === 'recuperar_cupo') {
        const { citaId } = await this.recuperacion.recuperar({
          cupoId: cupo.id,
          pacienteId: oferta.pacienteId,
          tipoIdentificador: oferta.tipoIdentificador,
          centroId: cupo.centroId,
          especialidadCodigo: cupo.especialidadCodigo,
        });
        citaCreada = { id: citaId };
      } else if (cupoEsOfertable(cupo, ahora)) {
        // R5: rechazó o no contestó → el cupo pasa a la siguiente persona de la lista
        siguienteOferta = await this.ofrecerCupo.ofrecerAlSiguiente(cupo, body.usuarioId, ahora);
      }

      const cupoActual = (await this.cupos.obtener(cupo.id))!;
      return {
        oferta: aOfertaDto(registrada),
        siguienteOferta: siguienteOferta && aOfertaDto(siguienteOferta),
        sinMasCandidatos: efecto === 'pasar_a_la_siguiente' && !siguienteOferta,
        citaCreada,
        cupo: aCupoDto(cupoActual, ahora),
      };
    });
  }
}
