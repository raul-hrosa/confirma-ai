import { canBook, canCancel, linkState } from '@agenda/core';
import { DateTime } from 'luxon';
import { SlotTakenError, freeSlots, isOverlapError } from './booking';
import { prisma } from './db';
import { hashToken } from './tokens';

export class LinkClosedError extends Error {}
/** Cancel/reschedule attempted inside the professional's minimum-notice window. */
export class TooLateError extends Error {}

/** The appointment behind a client link, or null for an unknown token. */
export async function findByToken(token: string) {
  if (!token || token.length > 200) return null;
  return prisma.appointment.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { professional: true, service: true, client: { select: { name: true } } },
  });
}

type Loaded = NonNullable<Awaited<ReturnType<typeof findByToken>>>;

export function describeLink(a: Loaded, now = new Date()) {
  return {
    state: linkState(now, a.startsAt, a.status),
    canChange: canCancel(now, a.startsAt, a.professional.minCancelNoticeMin),
  };
}

async function loadOpen(token: string, now: Date): Promise<Loaded> {
  const a = await findByToken(token);
  if (!a || linkState(now, a.startsAt, a.status) !== 'open') throw new LinkClosedError();
  return a;
}

export async function confirmByToken(token: string, now = new Date()): Promise<void> {
  const a = await loadOpen(token, now);
  await prisma.appointment.update({ where: { id: a.id }, data: { status: 'CONFIRMED' } });
}

export async function cancelByToken(token: string, now = new Date()): Promise<void> {
  const a = await loadOpen(token, now);
  if (!canCancel(now, a.startsAt, a.professional.minCancelNoticeMin)) throw new TooLateError();
  // Conditional update: a concurrent cancel/finish by the professional wins cleanly.
  const r = await prisma.appointment.updateMany({
    where: { id: a.id, status: { in: ['SCHEDULED', 'CONFIRMED'] } },
    data: { status: 'CANCELLED' },
  });
  if (r.count !== 1) throw new LinkClosedError();
}

/** Moves the same appointment (same token) to a new free slot; it must be re-confirmed. */
export async function rescheduleByToken(
  token: string,
  newStart: Date,
  now = new Date(),
): Promise<void> {
  const a = await loadOpen(token, now);
  const pro = a.professional;
  if (!canCancel(now, a.startsAt, pro.minCancelNoticeMin)) throw new TooLateError();
  if (
    !canBook(now, newStart, {
      minNoticeMinutes: pro.minBookingNoticeMin,
      maxHorizonDays: pro.maxHorizonDays,
    })
  ) {
    throw new SlotTakenError();
  }

  const day = DateTime.fromJSDate(newStart, { zone: pro.timezone }).toFormat('yyyy-MM-dd');
  const endsAt = new Date(newStart.getTime() + a.service.durationMin * 60_000);
  try {
    await prisma.$transaction(async (tx) => {
      const free = await freeSlots(pro, a.service.durationMin, day, 1, now, tx, a.id);
      if (!free.some((s) => s.getTime() === newStart.getTime())) throw new SlotTakenError();
      const r = await tx.appointment.updateMany({
        where: { id: a.id, status: { in: ['SCHEDULED', 'CONFIRMED'] } },
        data: { startsAt: newStart, endsAt, status: 'SCHEDULED' },
      });
      if (r.count !== 1) throw new LinkClosedError();
    });
  } catch (e) {
    if (isOverlapError(e)) throw new SlotTakenError();
    throw e;
  }
}
