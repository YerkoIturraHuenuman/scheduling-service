import { toAppointment } from './mappers/sourceRows.mapper';
import { readCsv } from './readData';
import { Seeder } from './seeder';

export const scheduleSeeder: Seeder = {
  name: 'schedule',
  async run(tx) {
    const appointments = readCsv('agenda.csv').map(toAppointment);
    for (const appointment of appointments) {
      const { id, room, startsAt, durationMin, status, ...fixed } = appointment;
      const data = { room, startsAt, durationMin, status };
      await tx.appointment.upsert({
        where: { id },
        create: { id, centerId: 'CEN-01', ...fixed, ...data },
        update: data,
      });
    }
    return appointments.length;
  },
};
