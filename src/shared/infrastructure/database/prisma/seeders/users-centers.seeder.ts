import { ScryptAccessCodeHasher } from '../../../services/scrypt-access-code-hasher';
import { toCenter, toUser } from './mappers/source-rows.mapper';
import { readCsv, readJson } from './read-data';
import { ROLES } from './constants/source-values';
import { readStaffCodes } from './read-staff-codes';
import { Seeder } from './seeder';

export const usersCentersSeeder: Seeder = {
  name: 'users-centers',
  async run(tx) {
    for (const role of ROLES) {
      await tx.role.upsert({ where: { id: role.id }, create: role, update: { name: role.name } });
    }

    const centers = readCsv('centros.csv').map(toCenter);
    for (const { id, ...data } of centers) {
      await tx.center.upsert({ where: { id }, create: { id, ...data }, update: data });
    }

    const users = readJson<Array<{ id: string; nombre: string; rol: string; centro_id: string }>>('extras/usuarios.json').map(toUser);
    const hasher = new ScryptAccessCodeHasher();
    const staffCodes = readStaffCodes();
    for (const { id, ...data } of users) {
      const code = staffCodes[id];
      const accessCodeHash = code ? await hasher.hash(code) : undefined;
      await tx.user.upsert({ where: { id }, create: { id, ...data, accessCodeHash }, update: { ...data, ...(accessCodeHash ? { accessCodeHash } : {}) } });
    }
    return ROLES.length + centers.length + users.length;
  },
};
