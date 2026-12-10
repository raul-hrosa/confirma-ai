import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { sendDueReminders } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16 || !header?.startsWith('Bearer ')) return false;
  const given = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Sends the e-mail reminders due in the next 24h. Meant to be called by a scheduler (cron) with
 * `Authorization: Bearer $CRON_SECRET`. Idempotent: calling it often never repeats a reminder.
 */
export async function POST(req: Request) {
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: 'disabled' }, { status: 503 });
  if (!authorized(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const sent = await sendDueReminders();
  return NextResponse.json({ sent });
}
