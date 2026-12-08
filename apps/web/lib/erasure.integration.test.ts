// Integration test (needs migrated Postgres): LGPD erasure must leave no trace of the client.
import { DateTime } from 'luxon';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createBooking } from './booking';
import { prisma } from './db';

const TZ = 'America/Sao_Paulo';
const handle = `er-${Math.random().toString(36).slice(2, 10)}`;
let proId = '';
const day = DateTime.now().setZone(TZ).plus({ days: 7 }).startOf('day');

beforeAll(async () => {
  const pro = await prisma.professional.create({
    data: { name: 'Erase Pro', handle, email: `${handle}@example.com`, timezone: TZ },
  });
  proId = pro.id;
  await prisma.service.create({ data: { professionalId: pro.id, name: 'S', durationMin: 60 } });
  await prisma.availability.create({
    data: { professionalId: pro.id, weekday: day.weekday, startTime: '09:00', endTime: '12:00' },
  });
});

afterAll(async () => {
  await prisma.professional.deleteMany({ where: { id: proId } });
  await prisma.$disconnect();
});

describe('erasure', () => {
  it('deleting a client removes their appointments and message logs, and frees the slot', async () => {
    const service = await prisma.service.findFirstOrThrow({ where: { professionalId: proId } });
    const start = day.set({ hour: 9 }).toUTC().toJSDate();
    const req = {
      professionalHandle: handle,
      serviceId: service.id,
      startsAt: start,
      clientName: 'Apagar',
      clientPhone: '11912347777',
      reminderConsent: true,
    };
    const { appointmentId } = await createBooking(req);
    await prisma.messageLog.create({
      data: { appointmentId, type: 'reminder_manual', channel: 'WHATSAPP_MANUAL', status: 'SENT' },
    });
    const client = await prisma.client.findFirstOrThrow({ where: { professionalId: proId } });

    await prisma.client.delete({ where: { id: client.id } });

    expect(await prisma.appointment.count({ where: { professionalId: proId } })).toBe(0);
    expect(await prisma.messageLog.count({ where: { appointmentId } })).toBe(0);
    await expect(
      createBooking({ ...req, clientName: 'Outro', clientPhone: '11912346666' }),
    ).resolves.toBeTruthy();
  });

  it('deleting the professional removes everything they own', async () => {
    await prisma.professional.delete({ where: { id: proId } });
    expect(await prisma.client.count({ where: { professionalId: proId } })).toBe(0);
    expect(await prisma.service.count({ where: { professionalId: proId } })).toBe(0);
    expect(await prisma.availability.count({ where: { professionalId: proId } })).toBe(0);
  });
});
