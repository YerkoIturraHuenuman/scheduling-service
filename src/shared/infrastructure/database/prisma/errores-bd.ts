/**
 * Prisma envuelve los errores de Postgres de formas distintas según la operación (cliente, SQL crudo,
 * transacción). Esta función los reduce a lo único que el resto del código necesita: el SQLSTATE
 * (23P01 exclusión, 23505 único, 23503 llave foránea, 23000 trigger de historial) y la restricción.
 */
export interface ErrorPostgres {
  code: string;
  constraint?: string;
}

const SQLSTATE = /^[0-9A-Z]{5}$/;
const PRISMA_A_SQLSTATE: Record<string, string> = { P2002: '23505', P2003: '23503', P2034: '40001' };

function buscarSqlstate(valor: unknown, profundidad = 0): string | undefined {
  if (!valor || typeof valor !== 'object' || profundidad > 5) return undefined;
  const o = valor as Record<string, unknown>;
  for (const clave of ['originalCode', 'sqlState', 'sqlstate', 'code']) {
    const v = o[clave];
    if (typeof v === 'string' && SQLSTATE.test(v) && !PRISMA_A_SQLSTATE[v] && !/^P\d{4}$/.test(v)) return v;
  }
  for (const v of Object.values(o)) {
    const encontrado = buscarSqlstate(v, profundidad + 1);
    if (encontrado) return encontrado;
  }
  return undefined;
}

function buscarConstraint(valor: unknown, profundidad = 0): string | undefined {
  if (!valor || typeof valor !== 'object' || profundidad > 5) return undefined;
  const o = valor as Record<string, unknown>;
  if (typeof o.constraint === 'string') return o.constraint;
  const indice = (o.constraint as { index?: unknown } | undefined)?.index;
  if (typeof indice === 'string') return indice;
  // Exclusión y llaves foráneas: el nombre viene dentro del mensaje de Postgres (... constraint "nombre")
  if (typeof o.originalMessage === 'string') {
    const m = /constraint "([^"]+)"/.exec(o.originalMessage);
    if (m) return m[1];
  }
  for (const v of Object.values(o)) {
    const encontrado = buscarConstraint(v, profundidad + 1);
    if (encontrado) return encontrado;
  }
  return undefined;
}

export function errorDePostgres(error: unknown): ErrorPostgres | null {
  if (!error || typeof error !== 'object') return null;
  const prisma = (error as { code?: unknown }).code;
  const code =
    (typeof prisma === 'string' && PRISMA_A_SQLSTATE[prisma]) ||
    buscarSqlstate((error as { meta?: unknown }).meta) ||
    buscarSqlstate(error);
  if (!code) return null;
  return { code, constraint: buscarConstraint((error as { meta?: unknown }).meta) ?? buscarConstraint(error) };
}
