export class TransicionInvalidaError extends Error {
  readonly kind = 'unprocessable' as const;
  readonly code = 'TRANSICION_INVALIDA';
  readonly details: { citaId: string; desde: string; hacia: string; permitidas: string[] };

  constructor(citaId: string, desde: string, hacia: string, permitidas: string[]) {
    super(
      permitidas.length
        ? `La cita ${citaId} está "${desde}": no puede pasar a "${hacia}". Desde "${desde}" solo se permite: ${permitidas.join(', ')}.`
        : `La cita ${citaId} está "${desde}" y es un estado final: no puede pasar a "${hacia}".`,
    );
    this.details = { citaId, desde, hacia, permitidas };
  }
}
