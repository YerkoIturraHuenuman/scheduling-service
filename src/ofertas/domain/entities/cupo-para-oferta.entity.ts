export interface CupoParaOferta {
  id: number;
  citaId: string;
  centroId: string;
  profesionalId: string;
  profesionalNombre: string;
  box: string;
  especialidadCodigo: number;
  especialidadNombre: string;
  inicio: Date;
  fin: Date;
  estado: 'abierto' | 'recuperado';
  liberadoEn: Date;
}

/** Un cupo se puede ofrecer mientras no esté recuperado y su hora no haya pasado. */
export function cupoEsOfertable(cupo: Pick<CupoParaOferta, 'estado' | 'inicio'>, ahora: Date): boolean {
  return cupo.estado === 'abierto' && cupo.inicio.getTime() > ahora.getTime();
}
