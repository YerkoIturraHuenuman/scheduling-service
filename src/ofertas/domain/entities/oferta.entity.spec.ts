import { efectoDeRespuesta } from './oferta.entity';

describe('R5 · efecto de la respuesta a una oferta', () => {
  it('aceptar recupera el cupo', () => {
    expect(efectoDeRespuesta('acepta')).toBe('recuperar_cupo');
  });
  it('rechazar o no contestar pasa el cupo a la siguiente persona', () => {
    expect(efectoDeRespuesta('rechaza')).toBe('pasar_a_la_siguiente');
    expect(efectoDeRespuesta('no_contesta')).toBe('pasar_a_la_siguiente');
  });
});
