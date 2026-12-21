export function readStaffCodes(): Record<string, string> {
  const raw = process.env.SEED_STAFF_CODES;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    throw new Error('SEED_STAFF_CODES must be a JSON object such as {"USR-01":"<code>"}');
  }
}
