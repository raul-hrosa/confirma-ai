// Integration tests (need migrated Postgres). Run with `pnpm test:integration`.
import { DateTime } from 'luxon';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  LinkClosedError,
  TooLateError,
  cancelByToken,
  confirmByToken,
  findByToken,
  rescheduleByToken,
} from './appointment-link';
import { SlotTakenError, createBooking } from './booking';
import { prisma } from './db';

const TZ = 'America/Sao_Paulo';
const handle = `lk-${Math.random().toString(36).slice(2, 10)}`;
let proId = '';
let serviceId = '';
const now = new Date();
const day = DateTime.now().setZone(TZ).plus({ days: 7 }).startOf('day');
const at = (h: number) => day.set({ hour: h }).toUTC().toJSDate();
let n = 0;

async function book(start: Date) {
  n += 1;
  return createBooking(
    {
      professionalHandle: handle,
      serviceId,
      startsAt: start,
      clientName: `Cli ${n}`,
      clientPhone: `1191234${String(2000 + n)}`,
      reminderConsent: false,
    },
    now,
  );
}

beforeAll(async () => {
  const pro = await prisma.professional.create({
    data: { name: 'Link Pro', handle, email: `${handle}@example.com`, timezone: TZ },
  });
  proId = pro.id;
  serviceId = (
    await prisma.service.create({ data: { professionalId: pro.id, name: 'S', durationMin: 60 } })
  ).id;
  await prisma.availability.create({
    data: { professionalId: pro.id, weekday: day.weekday, startTime: '08:00', endTime: '23:00' },
  });
});

afterAll(async () => {
  await prisma.professional.delete({ where: { id: proId } });
  await prisma.$disconnect();
});

describe('client link', () => {
  it('returns null for unknown or garbage tokens', async () => {
    expect(await findByToken('does-not-exist')).toBeNull();
    expect(await findByToken('')).toBeNull();
    expect(await findByToken('x'.repeat(500))).toBeNull();
  });

  it('confirms an open appointment', async () => {
    const { token } = await book(at(8));
    await confirmByToken(token, now);
    expect((await findByToken(token))?.status).toBe('CONFIRMED');
  });

  it('cancels outside the notice window and frees the slot', async () => {
    const { token } = await book(at(9));
    await cancelByToken(token, now);
    expect((await findByToken(token))?.status).toBe('CANCELLED');
    await expect(book(at(9))).resolves.toBeTruthy();
  });

  it('refuses to act on a cancelled link', async () => {
    const { token } = await book(at(10));
    await cancelByToken(token, now);
    await expect(confirmByToken(token, now)).rejects.toBeInstanceOf(LinkClosedError);
    await expect(cancelByToken(token, now)).rejects.toBeInstanceOf(LinkClosedError);
  });

  it('expires once the appointment has started', async () => {
    const { token } = await book(at(11));
    const afterStart = new Date(at(11).getTime() + 1000);
    await expect(confirmByToken(token, afterStart)).rejects.toBeInstanceOf(LinkClosedError);
  });

  it('blocks cancel and reschedule inside the notice window, exactly at the limit allows', async () => {
    const { token } = await book(at(12));
    const limit = 1440 * 60_000; // default minCancelNoticeMin = 24h
    const justInside = new Date(at(12).getTime() - limit + 1000);
    await expect(cancelByToken(token, justInside)).rejects.toBeInstanceOf(TooLateError);
    await expect(rescheduleByToken(token, at(13), justInside)).rejects.toBeInstanceOf(TooLateError);
    const exactly = new Date(at(12).getTime() - limit);
    await expect(cancelByToken(token, exactly)).resolves.toBeUndefined();
  });

  it('reschedules to a free slot, needs reconfirmation, and frees the old slot', async () => {
    const { token } = await book(at(14));
    await confirmByToken(token, now);
    await rescheduleByToken(token, at(15), now);
    const a = await findByToken(token);
    expect(a?.startsAt.getTime()).toBe(at(15).getTime());
    expect(a?.status).toBe('SCHEDULED');
    await expect(book(at(14))).resolves.toBeTruthy();
  });

  it('can shift an appointment onto a time overlapping its own old slot', async () => {
    const { token } = await book(at(16));
    const half = new Date(at(16).getTime() + 30 * 60_000);
    await expect(rescheduleByToken(token, half, now)).resolves.toBeUndefined();
  });

  it('rejects rescheduling onto a taken slot', async () => {
    await book(at(18));
    const { token } = await book(at(19));
    await expect(rescheduleByToken(token, at(18), now)).rejects.toBeInstanceOf(SlotTakenError);
    expect((await findByToken(token))?.startsAt.getTime()).toBe(at(19).getTime());
  });

  it('only one of two concurrent reschedules into the same slot wins', async () => {
    const a = await book(at(20));
    const b = await book(at(22));
    const target = at(21);
    const results = await Promise.allSettled([
      rescheduleByToken(a.token, target, now),
      rescheduleByToken(b.token, target, now),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(failed?.reason).toBeInstanceOf(SlotTakenError);
  });

  it('a token only ever reaches its own appointment', async () => {
    const x = await book(at(13));
    const y = await book(at(10));
    await cancelByToken(x.token, now);
    expect((await findByToken(y.token))?.status).toBe('SCHEDULED');
  });
});
