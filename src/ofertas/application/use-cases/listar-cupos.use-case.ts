import { Injectable } from '@nestjs/common';
import { ClockPort } from '@/shared/application/ports/clock.port';
import { CuposLecturaPort } from '../../domain/ports/cupos-lectura.port';
import { aCupoDto, CupoDto } from '../dto/cupo.dto';
import { ListarCuposQuery } from '../dto/listar-cupos.query';

@Injectable()
export class ListarCuposUseCase {
  constructor(
    private readonly cupos: CuposLecturaPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(q: ListarCuposQuery): Promise<CupoDto[]> {
    const ahora = this.clock.now();
    const cupos = await this.cupos.listar({ centroId: q.centroId, estado: q.estado });
    return cupos.map((c) => aCupoDto(c, ahora));
  }
}
