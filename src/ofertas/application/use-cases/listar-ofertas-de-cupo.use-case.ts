import { Injectable } from '@nestjs/common';
import { CupoNoEncontradoError } from '../../domain/errors/cupo-no-encontrado.error';
import { CuposLecturaPort } from '../../domain/ports/cupos-lectura.port';
import { OfertasRepositoryPort } from '../../domain/ports/ofertas-repository.port';
import { aOfertaDto, OfertaDto } from '../dto/oferta.dto';

@Injectable()
export class ListarOfertasDeCupoUseCase {
  constructor(
    private readonly cupos: CuposLecturaPort,
    private readonly ofertas: OfertasRepositoryPort,
  ) {}

  async execute(cupoId: number): Promise<OfertaDto[]> {
    if (!(await this.cupos.obtener(cupoId))) throw new CupoNoEncontradoError(cupoId);
    return (await this.ofertas.listarPorCupo(cupoId)).map(aOfertaDto);
  }
}
