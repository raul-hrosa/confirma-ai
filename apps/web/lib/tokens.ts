import { createHash, randomBytes } from 'node:crypto';

/** 256 bits of randomness, URL-safe. Sent to the user; never stored. */
export function generateToken(): string {
  return randomBytes(32).toString('base64url');
}

/** What we store and look up by. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
