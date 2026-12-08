import { createHash, createHmac, randomBytes } from 'node:crypto';

/** 256 bits of randomness, URL-safe. Sent to the user; never stored. */
export function generateToken(): string {
  return randomBytes(32).toString('base64url');
}

/** What we store and look up by. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function secret(): string {
  const s = process.env.APP_SECRET;
  if (!s || s.length < 32) throw new Error('APP_SECRET must be set (at least 32 characters)');
  return s;
}

/**
 * The client-link token of an appointment, derived (HMAC) from its id and APP_SECRET.
 * It is unguessable without the secret, yet reproducible, so a reminder can be rebuilt
 * later without storing the raw token. Only its hash is stored in the database.
 */
export function deriveAppointmentToken(appointmentId: string): string {
  return createHmac('sha256', secret())
    .update(`appointment-link:${appointmentId}`)
    .digest('base64url');
}
