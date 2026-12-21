import { SQLSTATE, PRISMA_TO_SQLSTATE } from '../../constants/db-errors.constants';

export interface ErrorPostgres {
  code: string;
  constraint?: string;
}

function findSqlstate(value: unknown, depth = 0): string | undefined {
  if (!value || typeof value !== 'object' || depth > 5) return undefined;
  const o = value as Record<string, unknown>;
  for (const key of ['originalCode', 'sqlState', 'sqlstate', 'code']) {
    const v = o[key];
    if (typeof v === 'string' && SQLSTATE.test(v) && !PRISMA_TO_SQLSTATE[v] && !/^P\d{4}$/.test(v)) return v;
  }
  for (const v of Object.values(o)) {
    const found = findSqlstate(v, depth + 1);
    if (found) return found;
  }
  return undefined;
}

function findConstraint(value: unknown, depth = 0): string | undefined {
  if (!value || typeof value !== 'object' || depth > 5) return undefined;
  const o = value as Record<string, unknown>;
  if (typeof o.constraint === 'string') return o.constraint;
  const index = (o.constraint as { index?: unknown } | undefined)?.index;
  if (typeof index === 'string') return index;
  if (typeof o.originalMessage === 'string') {
    const m = /constraint "([^"]+)"/.exec(o.originalMessage);
    if (m) return m[1];
  }
  for (const v of Object.values(o)) {
    const found = findConstraint(v, depth + 1);
    if (found) return found;
  }
  return undefined;
}

export function postgresError(error: unknown): ErrorPostgres | null {
  if (!error || typeof error !== 'object') return null;
  const prisma = (error as { code?: unknown }).code;
  const code =
    (typeof prisma === 'string' && PRISMA_TO_SQLSTATE[prisma]) ||
    findSqlstate((error as { meta?: unknown }).meta) ||
    findSqlstate(error);
  if (!code) return null;
  return { code, constraint: findConstraint((error as { meta?: unknown }).meta) ?? findConstraint(error) };
}
