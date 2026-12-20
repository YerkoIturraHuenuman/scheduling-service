import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'csv-parse/sync';

export const DATA_DIR = process.env.DATA_DIR ?? join(process.cwd(), 'data');

export function readCsv(relativePath: string, delimiter = ','): Record<string, string>[] {
  const content = readFileSync(join(DATA_DIR, relativePath), 'utf8');
  return parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
    delimiter,
  });
}

export function readJson<T>(relativePath: string): T {
  return JSON.parse(readFileSync(join(DATA_DIR, relativePath), 'utf8')) as T;
}
