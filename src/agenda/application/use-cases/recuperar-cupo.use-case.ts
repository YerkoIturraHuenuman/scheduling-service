import { Injectable } from '@nestjs/common';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { UnitOfWorkPort } from '@/shared/application/ports/unit-of-work.port';
import { CupoNoRecuperableError } from '../../domain/errors/cupo-no-recuperable.error';
import { PacienteConCitaError } from '../../domain/errors/paciente-con-cita.error';
import { CitasRepositoryPort } from '../../domain/ports/citas-repository.port';
import { CuposRepositoryPort } from '../../domain/ports/cupos-repository.port';

/** Tipo de consulta de la cita recuperada: primera consulta (código N°231 = 1). Ver README, decisiones. */
export const TIPO_CONSULTA_CUPO_RECUPERADO = 1;

export interface RecuperarCupoInput {
  cupoId: number;
  pacienteId: string;
  tipoIdentificador: number;
}

/** API pública del módulo agenda: quien aceptó el cupo pasa a tener una cita en ese horario. */
@Injectable()
export class RecuperarCupoUseCase {
  constructor(
    private readonly cupos: CuposRepositoryPort,
    private readonly citas: CitasRepositoryPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: RecuperarCupoInput): Promise<{ citaId: string }> {
    return this.unitOfWork.run(async () => {
      const cupo = await this.cupos.obtenerParaActualizar(input.cupoId);
      if (!cupo) throw new CupoNoRecuperableError(input.cupoId, 'no existe');
      if (cupo.estado !== 'abierto') throw new CupoNoRecuperableError(cupo.id, 'ya fue recuperado');

      const ahora = this.clock.now();
      if (cupo.inicio.getTime() <= ahora.getTime()) throw new CupoNoRecuperableError(cupo.id, 'su hora de inicio ya pasó');

      // R4 otra vez: entre ofrecer y aceptar la persona pudo recibir otra cita
      const choque = await this.citas.buscarCitaQueSeCruza(input.pacienteId, cupo.inicio, cupo.fin);
      if (choque) throw new PacienteConCitaError(input.pacienteId, choque);

      const citaId = await this.citas.crearDesdeCupo({
        centroId: cupo.centroId,
        profesionalId: cupo.profesionalId,
        box: cupo.box,
        especialidadCodigo: cupo.especialidadCodigo,
        tipoConsultaCodigo: TIPO_CONSULTA_CUPO_RECUPERADO,
        pacienteId: input.pacienteId,
        tipoIdentificador: input.tipoIdentificador,
        inicio: cupo.inicio,
        duracionMin: Math.round((cupo.fin.getTime() - cupo.inicio.getTime()) / 60_000),
      });
      await this.cupos.marcarRecuperado(cupo.id, citaId, ahora);
      return { citaId };
    });
  }
}
