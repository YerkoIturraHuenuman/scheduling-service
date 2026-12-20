import { Injectable } from '@nestjs/common';
import { toLocalDate, toLocalIso } from '@/shared/application/dto/local-time';
import { ClockPort } from '@/shared/application/ports/clock.port';

/** La hora del centro según el servidor (con reloj simulado, la fecha de referencia del paquete de datos). */
@Injectable()
export class ObtenerAhoraUseCase {
  constructor(private readonly clock: ClockPort) {}
  execute(): { ahora: string; fecha: string } {
    const ahora = this.clock.now();
    return { ahora: toLocalIso(ahora), fecha: toLocalDate(ahora) };
  }
}
