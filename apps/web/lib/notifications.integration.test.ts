// Integration tests (need migrated Postgres). Run with `pnpm test:integration`.
import { DateTime } from 'luxon';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createBooking } from './booking';
import { prisma } from './db';
import { notifyClient, notifyProfessional, sendDueReminders } from './notifications';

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

describe('notifyClient and reminders', () => {
  const phone = '11912348888';
  let apptId = '';

  beforeAll(async () => {
    const service = await prisma.service.findFirstOrThrow({ where: { professionalId: proId } });
    const r = await createBooking({
      professionalHandle: handle,
      serviceId: service.id,
      startsAt: day.set({ hour: 10 }).toUTC().toJSDate(),
      clientName: 'Cliente E',
      clientPhone: phone,
      clientEmail: 'Cliente.E@Example.com',
      reminderConsent: true,
    });
    apptId = r.appointmentId;
  });

  it('stores the e-mail lower-cased', async () => {
    const c = await prisma.client.findFirstOrThrow({
      where: { professionalId: proId, phone: '+55' + phone },
    });
    expect(c.email).toBe('cliente.e@example.com');
  });

  it('does nothing for a client without e-mail', async () => {
    expect(await notifyClient('booking_confirmed_client', appointmentId)).toBe(false);
    expect(
      await prisma.messageLog.count({ where: { appointmentId, type: 'booking_confirmed_client' } }),
    ).toBe(0);
  });

  it('sends the confirmation once even when called concurrently', async () => {
    const results = await Promise.all([
      notifyClient('booking_confirmed_client', apptId),
      notifyClient('booking_confirmed_client', apptId),
      notifyClient('booking_confirmed_client', apptId),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    const logs = await prisma.messageLog.findMany({
      where: { appointmentId: apptId, type: 'booking_confirmed_client' },
    });
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ channel: 'EMAIL', status: 'SENT' });
  });

  it('sends reminders only inside the window, once, and not when cancelled', async () => {
    const start = (await prisma.appointment.findUniqueOrThrow({ where: { id: apptId } })).startsAt;
    const early = new Date(start.getTime() - 30 * 3_600_000);
    const inWindow = new Date(start.getTime() - 5 * 3_600_000);
    const countFor = () =>
      prisma.messageLog.count({ where: { appointmentId: apptId, type: 'reminder_client' } });

    await sendDueReminders(early);
    expect(await countFor()).toBe(0);

    await sendDueReminders(inWindow);
    await sendDueReminders(inWindow);
    expect(await countFor()).toBe(1);

    await prisma.appointment.update({ where: { id: apptId }, data: { status: 'CANCELLED' } });
    expect(await notifyClient('reminder_client', apptId)).toBe(false);
  });

  it('skips the reminder when the client did not consent', async () => {
    const service = await prisma.service.findFirstOrThrow({ where: { professionalId: proId } });
    const r = await createBooking({
      professionalHandle: handle,
      serviceId: service.id,
      startsAt: day.set({ hour: 11 }).toUTC().toJSDate(),
      clientName: 'Cliente S',
      clientPhone: '11912347777',
      clientEmail: 'sem.consentimento@example.com',
      reminderConsent: false,
    });
    expect(await notifyClient('reminder_client', r.appointmentId)).toBe(false);
    expect(await notifyClient('booking_confirmed_client', r.appointmentId)).toBe(true);
  });
});
