/**
 * R7: quien tuvo 2 o más no_asistio en los últimos 90 días, contados desde la fecha de referencia,
 * aparece marcado como «riesgo de inasistencia».
 */
export const UMBRAL_INASISTENCIAS = 2;
export const VENTANA_DIAS = 90;

export function esRiesgoDeInasistencia(inasistenciasEnVentana: number): boolean {
  return inasistenciasEnVentana >= UMBRAL_INASISTENCIAS;
}

/** Ventana [desde, hasta] en fechas AAAA-MM-DD, ambas incluidas. */
export function ventanaDeRiesgo(fechaReferencia: Date): { desde: string; hasta: string } {
  const hasta = fechaReferencia.toISOString().slice(0, 10);
  const desde = new Date(fechaReferencia.getTime() - VENTANA_DIAS * 86_400_000).toISOString().slice(0, 10);
  return { desde, hasta };
}
