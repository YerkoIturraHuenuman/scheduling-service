import { toAttendance } from './mappers/source-rows.mapper';
import { readCsv } from './read-data';
import { Seeder } from './seeder';

export const historySeeder: Seeder = {
  name: 'attendance-history',
  async run(tx) {
    const rows = readCsv('historial_asistencia.csv').map(toAttendance);
    await tx.attendanceHistory.createMany({ data: rows, skipDuplicates: true });
    return rows.length;
  },
};
