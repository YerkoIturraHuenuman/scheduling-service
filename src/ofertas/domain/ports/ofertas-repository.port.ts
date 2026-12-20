import { NuevaOferta, Oferta, RespuestaRegistrable } from '../entities/oferta.entity';

export abstract class OfertasRepositoryPort {
  abstract crear(oferta: NuevaOferta, ofrecidaEn: Date, ofrecidaPor: string): Promise<Oferta>;
  abstract obtener(ofertaId: number): Promise<Oferta | null>;
  abstract obtenerParaActualizar(ofertaId: number): Promise<Oferta | null>;
  abstract registrarRespuesta(ofertaId: number, respuesta: RespuestaRegistrable, en: Date, por: string): Promise<Oferta>;
  abstract listarPorCupo(cupoId: number): Promise<Oferta[]>;
  abstract obtenerPendienteDeCupo(cupoId: number): Promise<Oferta | null>;
  abstract pacientesYaOfrecidos(cupoId: number): Promise<string[]>;
  abstract siguienteOrden(cupoId: number): Promise<number>;
}
