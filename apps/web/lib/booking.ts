import { generateSlots, normalizePhone } from '@agenda/core';
import { randomUUID } from 'node:crypto';
import { DateTime } from 'luxon';
import { prisma } from './db';
import { Prisma } from './generated/prisma/client';
import { deriveAppointmentToken, hashToken } from './tokens';

/** Distance between offered start times. */
export const SLOT_STEP_MIN = 30;
/** How many days ahead the public page lists (capped by the professional's horizon). */
export const LISTED_DAYS = 30;

export class SlotTakenError extends Error {
  constructor() {
    super('Slot is no longer available');
  }
}
export class BookingInputError extends Error {}

type ProfessionalRules = {
  id: string;
  timezone: string;
  minBookingNoticeMin: number;
  maxHorizonDays: number;
};

/**
 * Postgres exclusion violation (23P01) raised by Appointment_no_overlap. Competing inserts for the
 * same slot can also be aborted as a deadlock (40P01) or serialization failure (40001, Prisma
 * P2034). In every case another booking won the slot, so they all mean "slot taken".
 */
export function isOverlapError(e: unknown): boolean {
  const text =
    e instanceof Error
      ? `${e.message} ${JSON.stringify(e, Object.getOwnPropertyNames(e))}`
      : String(e);
  return ['Appointment_no_overlap', '23P01', '40P01', 'P2034', 'deadlock'].some((m) =>
    text.includes(m),
  );
}

export async function freeSlots(
  pro: ProfessionalRules,
  durationMin: number,
  fromDate: string,
  days: number,
  now: Date,
  db: Prisma.TransactionClient | typeof prisma = prisma,
  /** Ignore this appointment's own time (used when rescheduling it). */
  excludeAppointmentId?: string,
): Promise<Date[]> {
  const from = DateTime.fromISO(fromDate, { zone: pro.timezone });
  const rangeStart = from.minus({ days: 1 }).toJSDate();
  const rangeEnd = from.plus({ days: days + 1 }).toJSDate();

  const [availability, blocks, appointments] = await Promise.all([
    db.availability.findMany({ where: { professionalId: pro.id } }),
    db.block.findMany({
      where: { professionalId: pro.id, startsAt: { lt: rangeEnd }, endsAt: { gt: rangeStart } },
    }),
    db.appointment.findMany({
      where: {
        professionalId: pro.id,
        ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        startsAt: { lt: rangeEnd },
        endsAt: { gt: rangeStart },
      },
    }),
  ]);

  return generateSlots({
    timezone: pro.timezone,
    availability: availability.map((a) => ({
      weekday: a.weekday,
      start: a.startTime,
      end: a.endTime,
    })),
    serviceDurationMin: durationMin,
    bufferMin: 0,
    stepMin: SLOT_STEP_MIN,
    blocks: blocks.map((b) => ({ start: b.startsAt, end: b.endsAt })),
    appointments: appointments.map((a) => ({ start: a.startsAt, end: a.endsAt })),
    now,
    fromDate,
    days,
    minNoticeMinutes: pro.minBookingNoticeMin,
    maxHorizonDays: pro.maxHorizonDays,
  });
}

/** Free slots grouped by local day ("yyyy-MM-dd"), for the public page. */
export async function listFreeSlotsByDay(
  pro: ProfessionalRules,
  durationMin: number,
  now = new Date(),
  excludeAppointmentId?: string,
): Promise<Map<string, Date[]>> {
  const today = DateTime.fromJSDate(now, { zone: pro.timezone }).toFormat('yyyy-MM-dd');
  const slots = await freeSlots(
    pro,
    durationMin,
    today,
    Math.min(LISTED_DAYS, pro.maxHorizonDays),
    now,
    prisma,
    excludeAppointmentId,
  );
  const byDay = new Map<string, Date[]>();
  for (const s of slots) {
    const key = DateTime.fromJSDate(s, { zone: pro.timezone }).toFormat('yyyy-MM-dd');
    byDay.set(key, [...(byDay.get(key) ?? []), s]);
  }
  return byDay;
}

export interface BookingRequest {
  professionalHandle: string;
  serviceId: string;
  startsAt: Date;
  clientName: string;
  clientPhone: string;
  /** Optional. Validated by the caller (zod); stored lower-cased. */
  clientEmail?: string;
  reminderConsent: boolean;
}

/**
 * Books a slot atomically. The slot is re-derived on the server (the client's choice is never
 * trusted) and the database exclusion constraint is the final arbiter between concurrent bookings.
 * Returns the raw confirmation token (only its hash is stored).
 */
export async function createBooking(
  req: BookingRequest,
  now = new Date(),
): Promise<{ appointmentId: string; token: string }> {
  const phone = normalizePhone(req.clientPhone);
  const name = req.clientName.trim();
  const email = req.clientEmail?.trim().toLowerCase() || null;
  if (!phone || name.length < 2 || name.length > 80 || Number.isNaN(req.startsAt.getTime())) {
    throw new BookingInputError('Invalid booking data');
  }

  const pro = await prisma.professional.findUnique({ where: { handle: req.professionalHandle } });
  const service = pro
    ? await prisma.service.findFirst({
        where: { id: req.serviceId, professionalId: pro.id, active: true },
      })
    : null;
  if (!pro || !service) throw new BookingInputError('Unknown professional or service');

  const localDay = DateTime.fromJSDate(req.startsAt, { zone: pro.timezone }).toFormat('yyyy-MM-dd');
  const appointmentId = randomUUID();
  const token = deriveAppointmentToken(appointmentId);
  const endsAt = new Date(req.startsAt.getTime() + service.durationMin * 60_000);

  try {
    return await prisma.$transaction(async (tx) => {
      const free = await freeSlots(pro, service.durationMin, localDay, 1, now, tx);
      if (!free.some((s) => s.getTime() === req.startsAt.getTime())) throw new SlotTakenError();

      const client = await tx.client.upsert({
        where: { professionalId_phone: { professionalId: pro.id, phone } },
        update: {
          name,
          ...(email ? { email } : {}),
          ...(req.reminderConsent ? { reminderConsentAt: now } : {}),
        },
        create: {
          professionalId: pro.id,
          name,
          phone,
          email,
          reminderConsentAt: req.reminderConsent ? now : null,
        },
      });
      const appointment = await tx.appointment.create({
        data: {
          id: appointmentId,
          professionalId: pro.id,
          clientId: client.id,
          serviceId: service.id,
          startsAt: req.startsAt,
          endsAt,
          tokenHash: hashToken(token),
        },
      });
      return { appointmentId: appointment.id, token };
    });
  } catch (e) {
    if (isOverlapError(e)) throw new SlotTakenError();
    throw e;
  }
}
