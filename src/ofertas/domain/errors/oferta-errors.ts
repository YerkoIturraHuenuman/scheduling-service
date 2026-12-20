export class OfertaNoEncontradaError extends Error {
  readonly kind = 'not_found' as const;
  readonly code = 'OFERTA_NO_ENCONTRADA';
  constructor(ofertaId: number) {
    super(`No existe la oferta ${ofertaId}.`);
  }
}

export class OfertaYaRespondidaError extends Error {
  readonly kind = 'conflict' as const;
  readonly code = 'OFERTA_YA_RESPONDIDA';
  constructor(ofertaId: number, respuesta: string) {
    super(`La oferta ${ofertaId} ya tiene respuesta ("${respuesta}") y el historial no se modifica.`);
  }
}

export class OfertaPendienteError extends Error {
  readonly kind = 'conflict' as const;
  readonly code = 'OFERTA_PENDIENTE_EXISTENTE';
  constructor(cupoId: number, pacienteId: string) {
    super(`El cupo ${cupoId} ya está ofrecido a ${pacienteId}: registra su respuesta antes de ofrecerlo a otra persona.`);
  }
}

export class SinCandidatosError extends Error {
  readonly kind = 'conflict' as const;
  readonly code = 'SIN_CANDIDATOS';
  constructor(cupoId: number) {
    super(`No quedan personas en la lista de espera a quienes ofrecer el cupo ${cupoId}.`);
  }
}
