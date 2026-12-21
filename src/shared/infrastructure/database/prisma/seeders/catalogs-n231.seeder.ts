import { N231_CATALOG_FILES } from './constants/source-values';
import { toCatalogEntry } from './mappers/source-rows.mapper';
import { readCsv } from './read-data';
import { Seeder } from './seeder';

export const catalogsN231Seeder: Seeder = {
  name: 'catalogs-n231',
  async run(tx) {
    const read = (file: string) => readCsv(file, ';').map(toCatalogEntry);
    const catalogs = [
      { delegate: tx.specialty, rows: read(N231_CATALOG_FILES.specialties) },
      { delegate: tx.clinicConsultation, rows: read(N231_CATALOG_FILES.clinicConsultations) },
      { delegate: tx.identifierType, rows: read(N231_CATALOG_FILES.identifierTypes) },
      { delegate: tx.region, rows: read(N231_CATALOG_FILES.regions) },
      { delegate: tx.commune, rows: read(N231_CATALOG_FILES.communes) },
    ];
    let total = 0;
    for (const { delegate, rows } of catalogs) {
      for (const row of rows) {
        await (delegate as any).upsert({ where: { code: row.code }, create: row, update: { name: row.name } });
      }
      total += rows.length;
    }
    return total;
  },
};
