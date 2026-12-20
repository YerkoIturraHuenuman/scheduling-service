import { errorDePostgres } from './errores-bd';

describe('errorDePostgres', () => {
  it('lee la exclusión (R6) con el nombre de la restricción', () => {
    const error = {
      code: 'P2039',
      meta: {
        driverAdapterError: {
          cause: {
            originalCode: '23P01',
            originalMessage: 'conflicting key value violates exclusion constraint "citas_box_sin_solape"',
          },
        },
      },
    };
    expect(errorDePostgres(error)).toEqual({ code: '23P01', constraint: 'citas_box_sin_solape' });
  });

  it('traduce los códigos de Prisma para único y llave foránea', () => {
    expect(errorDePostgres({ code: 'P2002', meta: { driverAdapterError: { cause: { constraint: { index: 'usuarios_pkey' } } } } })).toEqual({
      code: '23505',
      constraint: 'usuarios_pkey',
    });
    expect(errorDePostgres({ code: 'P2003' })?.code).toBe('23503');
  });

  it('en SQL crudo encuentra el SQLSTATE aunque venga como P2010', () => {
    expect(errorDePostgres({ code: 'P2010', meta: { driverAdapterError: { cause: { originalCode: '23000' } } } })?.code).toBe('23000');
  });

  it('un error que no es de Postgres no se interpreta', () => {
    expect(errorDePostgres(new Error('otro'))).toBeNull();
    expect(errorDePostgres(null)).toBeNull();
  });
});
