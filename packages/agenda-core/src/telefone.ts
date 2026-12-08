/**
 * Normalizes a phone number to E.164. Brazilian numbers may be typed without country code.
 * Returns null when the input is not a plausible phone number.
 */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');
  const international = trimmed.startsWith('+');

  if (international && !digits.startsWith('55')) {
    return /^[1-9]\d{9,14}$/.test(digits) ? `+${digits}` : null;
  }

  const national = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  // DDD: two digits, first 1-9, second 1-9 (no 0x area codes).
  if (!/^[1-9][1-9]/.test(national)) return null;
  if (national.length === 11 && national[2] === '9') return `+55${national}`; // mobile
  if (national.length === 10 && /[2-5]/.test(national[2] ?? '')) return `+55${national}`; // landline
  return null;
}
