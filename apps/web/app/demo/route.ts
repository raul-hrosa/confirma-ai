import { timingSafeEqual } from 'node:crypto';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { startSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { DEMO_HANDLE } from '@/lib/demo';
import { createRateLimiter } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const limiter = createRateLimiter(20, 15 * 60_000);

function keyMatches(given: string | null): boolean {
  const secret = process.env.DEMO_KEY;
  if (!secret || secret.length < 16 || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Permanent login to the demonstration account, for showing the product. It only exists when
 * DEMO_KEY is set, only opens the fake-data "demo" professional, and never exposes real accounts.
 */
export async function GET(req: Request) {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (!limiter(ip)) return new NextResponse('Muitas tentativas.', { status: 429 });
  if (!keyMatches(new URL(req.url).searchParams.get('k'))) {
    return new NextResponse('Não encontrado.', { status: 404 });
  }
  const demo = await prisma.professional.findUnique({ where: { handle: DEMO_HANDLE } });
  if (!demo)
    return new NextResponse('A conta de demonstração ainda não foi criada.', { status: 404 });
  await startSession(demo.id);
  return NextResponse.redirect(new URL('/painel', process.env.APP_URL ?? req.url), 303);
}
