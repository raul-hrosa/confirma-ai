import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { prisma } from './db';
import { sendMagicLink } from './email';
import { generateToken, hashToken } from './tokens';

export const LOGIN_TOKEN_TTL_MS = 15 * 60_000;
export const SESSION_TTL_MS = 30 * 24 * 3600_000;
export const MAX_LINKS_PER_EMAIL = 5;
const LINK_WINDOW_MS = 15 * 60_000;
export const SESSION_COOKIE = 'session';

export function appUrl(): string {
  return (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

/** Creates a single-use login token and emails the link. Returns false if rate limited. */
export async function issueMagicLink(email: string): Promise<boolean> {
  const since = new Date(Date.now() - LINK_WINDOW_MS);
  const recent = await prisma.loginToken.count({ where: { email, createdAt: { gt: since } } });
  if (recent >= MAX_LINKS_PER_EMAIL) return false;

  const token = generateToken();
  await prisma.loginToken.create({
    data: {
      email,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + LOGIN_TOKEN_TTL_MS),
    },
  });
  await sendMagicLink(email, `${appUrl()}/auth/verificar?token=${encodeURIComponent(token)}`);
  return true;
}

/** Atomically burns the token. Returns the email it was issued to, or null if invalid/used/expired. */
export async function consumeMagicLink(token: string): Promise<string | null> {
  const tokenHash = hashToken(token);
  const now = new Date();
  const burned = await prisma.loginToken.updateMany({
    where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  if (burned.count !== 1) return null;
  const row = await prisma.loginToken.findUnique({ where: { tokenHash } });
  return row?.email ?? null;
}

export async function startSession(professionalId: string): Promise<void> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.session.create({
    data: { professionalId, tokenHash: hashToken(token), expiresAt },
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

/** The logged-in professional, or null. Memoized per request. */
export const getCurrentProfessional = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { professional: true },
  });
  if (!session || session.expiresAt <= new Date()) return null;
  return session.professional;
});
