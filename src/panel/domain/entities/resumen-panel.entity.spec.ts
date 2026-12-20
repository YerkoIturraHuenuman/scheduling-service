import { proporcion } from './resumen-panel.entity';

describe('proporcion', () => {
  it('redondea a 3 decimales', () => expect(proporcion(1, 3)).toBe(0.333));
  it('sin datos no inventa una tasa', () => expect(proporcion(0, 0)).toBeNull());
  it('0 de N es 0, no null', () => expect(proporcion(0, 5)).toBe(0));
});
