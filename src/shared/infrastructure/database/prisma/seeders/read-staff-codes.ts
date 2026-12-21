import { DEV_STAFF_CODES } from './constants/dev-staff-codes.constants';

export function readStaffCodes(): Record<string, string> {
  const raw = process.env.SEED_STAFF_CODES;
  if (!raw) return process.env.NODE_ENV === 'production' ? {} : DEV_STAFF_CODES;
  try {
    const parsed = JSON.parse(raw);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    throw new Error('SEED_STAFF_CODES must be a JSON object such as {"USR-01":"<code>"}');
  }
}
