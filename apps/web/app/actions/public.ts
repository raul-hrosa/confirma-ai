'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { BookingInputError, SlotTakenError, createBooking } from '@/lib/booking';
import { notifyClient, notifyProfessional } from '@/lib/notifications';
import { emailSchema } from '@/lib/validation';
import { createRateLimiter } from '@/lib/rate-limit';

const bookingLimiter = createRateLimiter(10, 15 * 60_000);

const schema = z.object({
  handle: z.string().min(1).max(40),
  serviceId: z.uuid(),
  startsAt: z.iso.datetime(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(25),
  email: z.union([z.literal(''), emailSchema]),
});

export async function bookAppointment(formData: FormData): Promise<void> {
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const raw = Object.fromEntries(
    ['handle', 'serviceId', 'startsAt', 'name', 'phone', 'email'].map((k) => [
      k,
      formData.get(k) ?? '',
    ]),
  );
  const base = `/p/${encodeURIComponent(String(raw.handle ?? ''))}`;
  const back = `${base}/confirmar?servico=${raw.serviceId}&inicio=${encodeURIComponent(String(raw.startsAt))}`;

  if (!bookingLimiter(ip)) redirect(`${back}&erro=muitas`);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) redirect(`${back}&erro=dados`);

  const d = parsed.data;
  try {
    const { token, appointmentId } = await createBooking({
      professionalHandle: d.handle.toLowerCase(),
      serviceId: d.serviceId,
      startsAt: new Date(d.startsAt),
      clientName: d.name,
      clientPhone: d.phone,
      clientEmail: d.email || undefined,
      reminderConsent: formData.get('consent') === 'on',
    });
    await notifyProfessional('new_booking_pro', appointmentId);
    await notifyClient('booking_confirmed_client', appointmentId);
    redirect(`${base}/agendado?t=${encodeURIComponent(token)}`);
  } catch (e) {
    if (e instanceof SlotTakenError) redirect(`${base}?servico=${d.serviceId}&erro=ocupado`);
    if (e instanceof BookingInputError) redirect(`${back}&erro=dados`);
    throw e;
  }
}
