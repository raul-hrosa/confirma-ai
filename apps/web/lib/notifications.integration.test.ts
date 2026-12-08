// Integration tests (need migrated Postgres). Run with `pnpm test:integration`.
import { DateTime } from 'luxon';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createBooking } from './booking';
import { prisma } from './db';
import { notifyProfessional } from './notifications';

const TZ = 'America/Sao_Paulo';
const handle = `nt-${Math.random().toString(36).slice(2, 10)}`;
let proId = '';
let appointmentId = '';
const day = DateTime.now().setZone(TZ).plus({ days: 7 }).startOf('day');

beforeAll(async () => {
  const pro = await prisma.professional.create({
    data: { name: 'Notif Pro', handle, email: `${handle}@example.com`, timezone: TZ },
  });
  proId = pro.id;
  const service = await prisma.service.create({
    data: { professionalId: pro.id, name: 'S', durationMin: 60 },
  });
  await prisma.availability.create({
    data: { professionalId: pro.id, weekday: day.weekday, startTime: '09:00', endTime: '12:00' },
  });
  const r = await createBooking({
    professionalHandle: handle,
    serviceId: service.id,
    startsAt: day.set({ hour: 9 }).toUTC().toJSDate(),
    clientName: 'Cliente N',
    clientPhone: '11912349999',
    reminderConsent: false,
  });
  appointmentId = r.appointmentId;
});

afterAll(async () => {
  await prisma.professional.delete({ where: { id: proId } });
  await prisma.$disconnect();
});

describe('notifyProfessional', () => {
  it('logs and sends once even when called repeatedly or concurrently', async () => {
    await Promise.all([
      notifyProfessional('new_booking_pro', appointmentId),
      notifyProfessional('new_booking_pro', appointmentId),
      notifyProfessional('new_booking_pro', appointmentId),
    ]);
    await notifyProfessional('new_booking_pro', appointmentId);
    const logs = await prisma.messageLog.findMany({ where: { appointmentId } });
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ type: 'new_booking_pro', channel: 'EMAIL', status: 'SENT' });
  });

  it('a different event type is a separate message', async () => {
    await notifyProfessional('cancelled_pro', appointmentId);
    expect(await prisma.messageLog.count({ where: { appointmentId } })).toBe(2);
  });

  it('does not throw for an unknown appointment', async () => {
    await expect(
      notifyProfessional('new_booking_pro', '00000000-0000-4000-8000-000000000000'),
    ).resolves.toBeUndefined();
  });
});
