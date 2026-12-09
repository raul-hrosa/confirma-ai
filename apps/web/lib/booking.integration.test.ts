// Integration tests: need a migrated Postgres (DATABASE_URL). Run with `pnpm test:integration`.
import { DateTime } from 'luxon';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BookingInputError,
  SlotTakenError,
  createBooking,
  isOverlapError,
  listFreeSlotsByDay,
} from './booking';
import { prisma } from './db';

const TZ = 'America/Sao_Paulo';
const handle = `it-${Math.random().toString(36).slice(2, 10)}`;
let proId = '';
let serviceId = '';
const now = new Date();

// A day 7 days ahead, local 10:00 and 11:00 are inside the 09:00-12:00 availability.
const day = DateTime.now().setZone(TZ).plus({ days: 7 }).startOf('day');
const at = (h: number) => day.set({ hour: h }).toUTC().toJSDate();

function req(startsAt: Date, n: number) {
  return {
    professionalHandle: handle,
    serviceId,
    startsAt,
    clientName: `Cliente ${n}`,
    clientPhone: `1191234${String(1000 + n)}`,
    reminderConsent: true,
  };
}

beforeAll(async () => {
  const pro = await prisma.professional.create({
    data: { name: 'IT Pro', handle, email: `${handle}@example.com`, timezone: TZ },
  });
  proId = pro.id;
  const service = await prisma.service.create({
    data: { professionalId: pro.id, name: 'Sessão', durationMin: 60 },
  });
  serviceId = service.id;
  await prisma.availability.create({
    data: { professionalId: pro.id, weekday: day.weekday, startTime: '09:00', endTime: '12:00' },
  });
});

afterAll(async () => {
  await prisma.professional.delete({ where: { id: proId } });
  await prisma.$disconnect();
});

describe('createBooking', () => {
  it('lets exactly one of many concurrent requests win the same slot', async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, (_, i) => createBooking(req(at(10), i), now)),
    );
    const ok = results.filter((r) => r.status === 'fulfilled');
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(7);
    for (const f of failed) expect(f.reason).toBeInstanceOf(SlotTakenError);
    expect(
      await prisma.appointment.count({ where: { professionalId: proId, startsAt: at(10) } }),
    ).toBe(1);
  });

  it('stores only the token hash, never the raw token', async () => {
    const { token, appointmentId } = await createBooking(req(at(11), 20), now);
    const row = await prisma.appointment.findUniqueOrThrow({ where: { id: appointmentId } });
    expect(row.tokenHash).not.toBe(token);
    expect(row.tokenHash).toHaveLength(64);
  });

  it('rejects a slot that is already taken, with no partial data', async () => {
    await expect(createBooking(req(at(10), 30), now)).rejects.toBeInstanceOf(SlotTakenError);
    expect(
      await prisma.client.count({ where: { professionalId: proId, name: 'Cliente 30' } }),
    ).toBe(0);
  });

  it('rejects times outside availability and off-grid overlaps', async () => {
    await expect(createBooking(req(at(15), 40), now)).rejects.toBeInstanceOf(SlotTakenError);
    const offGrid = new Date(at(10).getTime() + 30 * 60_000);
    await expect(createBooking(req(offGrid, 41), now)).rejects.toBeInstanceOf(SlotTakenError);
  });

  it('rejects invalid phone and name', async () => {
    await expect(
      createBooking({ ...req(at(9), 50), clientPhone: 'abc' }, now),
    ).rejects.toBeInstanceOf(BookingInputError);
    await expect(createBooking({ ...req(at(9), 51), clientName: ' ' }, now)).rejects.toBeInstanceOf(
      BookingInputError,
    );
  });

  it('frees the slot again when the appointment is cancelled', async () => {
    await prisma.appointment.updateMany({
      where: { professionalId: proId, startsAt: at(10) },
      data: { status: 'CANCELLED' },
    });
    await expect(createBooking(req(at(10), 60), now)).resolves.toBeTruthy();
  });

  it('reuses the client for the same phone and records consent', async () => {
    const before = await prisma.client.count({ where: { professionalId: proId } });
    await createBooking(req(at(9), 70), now);
    const again = { ...req(at(9), 70), startsAt: at(9) };
    await expect(createBooking(again, now)).rejects.toBeInstanceOf(SlotTakenError);
    const after = await prisma.client.count({ where: { professionalId: proId } });
    expect(after).toBe(before + 1);
    const client = await prisma.client.findFirstOrThrow({
      where: { professionalId: proId, name: 'Cliente 70' },
    });
    expect(client.reminderConsentAt).not.toBeNull();
  });

  it('does not offer taken slots in the public listing', async () => {
    const pro = await prisma.professional.findUniqueOrThrow({ where: { id: proId } });
    const byDay = await listFreeSlotsByDay(pro, 60, now);
    const key = day.toFormat('yyyy-MM-dd');
    expect(byDay.get(key) ?? []).toHaveLength(0);
  });
});

describe('database constraint (last line of defence)', () => {
  it('rejects overlapping inserts that bypass the application check, and we recognise the error', async () => {
    const client = await prisma.client.create({
      data: { professionalId: proId, name: 'Raw', phone: '+5511900009999' },
    });
    const raw = at(14); // outside availability on purpose: raw inserts skip the app check
    const insert = (n: number) =>
      prisma.appointment.create({
        data: {
          professionalId: proId,
          clientId: client.id,
          serviceId,
          startsAt: raw,
          endsAt: new Date(raw.getTime() + 60 * 60_000),
          tokenHash: `raw-${n}-${Math.random()}`,
        },
      });
    const results = await Promise.allSettled([insert(1), insert(2), insert(3)]);
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(failed).toHaveLength(2);
    for (const f of failed) expect(isOverlapError(f.reason), String(f.reason)).toBe(true);
  });
});
