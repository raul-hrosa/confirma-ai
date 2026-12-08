'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  LinkClosedError,
  TooLateError,
  cancelByToken,
  confirmByToken,
  rescheduleByToken,
} from '@/lib/appointment-link';
import { SlotTakenError } from '@/lib/booking';
import { createRateLimiter } from '@/lib/rate-limit';

const limiter = createRateLimiter(30, 15 * 60_000);

async function guard(formData: FormData): Promise<string> {
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const token = String(formData.get('token') ?? '');
  if (!limiter(ip)) redirect(`/c/${encodeURIComponent(token)}?erro=muitas`);
  return token;
}

async function run(token: string, fn: () => Promise<void>, done: string): Promise<never> {
  const base = `/c/${encodeURIComponent(token)}`;
  try {
    await fn();
  } catch (e) {
    if (e instanceof TooLateError) redirect(`${base}?erro=prazo`);
    if (e instanceof LinkClosedError) redirect(`${base}?erro=encerrado`);
    if (e instanceof SlotTakenError) redirect(`${base}/remarcar?erro=ocupado`);
    throw e;
  }
  redirect(`${base}?${done}`);
}

export async function confirmAppointment(formData: FormData): Promise<void> {
  const token = await guard(formData);
  await run(token, () => confirmByToken(token), 'ok=confirmado');
}

export async function cancelAppointment(formData: FormData): Promise<void> {
  const token = await guard(formData);
  await run(token, () => cancelByToken(token), 'ok=cancelado');
}

export async function rescheduleAppointment(formData: FormData): Promise<void> {
  const token = await guard(formData);
  const start = new Date(String(formData.get('inicio') ?? ''));
  if (Number.isNaN(start.getTime()))
    redirect(`/c/${encodeURIComponent(token)}/remarcar?erro=ocupado`);
  await run(token, () => rescheduleByToken(token, start), 'ok=remarcado');
}
