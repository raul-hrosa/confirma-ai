'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  buildReminderText,
  buildWhatsAppLink,
  canMarkOutcome,
  normalizePhone,
  validateWindow,
  windowsConflict,
} from '@agenda/core';
import { appUrl } from '@/lib/auth';
import { requireProfessional } from '@/lib/auth-guard';
import { localInputToUtc } from '@/lib/datetime';
import { prisma } from '@/lib/db';
import { DEMO_HANDLE } from '@/lib/demo';
import { deriveAppointmentToken } from '@/lib/tokens';
import { endSession } from '@/lib/auth';
import {
  blockSchema,
  clientSchema,
  parsePriceToCents,
  serviceSchema,
  settingsSchema,
} from '@/lib/validation';

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === 'string' ? v : '';
}

// ---- Services -------------------------------------------------------------

export async function createService(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  const parsed = serviceSchema.safeParse({
    name: str(formData, 'name'),
    durationMin: str(formData, 'durationMin'),
  });
  const price = parsePriceToCents(str(formData, 'price'));
  if (!parsed.success || price === undefined) redirect('/painel/servicos?erro=dados');
  await prisma.service.create({
    data: {
      professionalId: pro.id,
      name: parsed.data.name,
      durationMin: parsed.data.durationMin,
      priceCents: price,
    },
  });
  revalidatePath('/painel/servicos');
  redirect('/painel/servicos');
}

export async function toggleService(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  const service = await prisma.service.findFirst({
    where: { id: str(formData, 'id'), professionalId: pro.id },
  });
  if (service) {
    await prisma.service.update({ where: { id: service.id }, data: { active: !service.active } });
  }
  revalidatePath('/painel/servicos');
}

/** Deletes only services never used; otherwise the professional should deactivate it. */
export async function deleteService(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  const id = str(formData, 'id');
  const used = await prisma.appointment.count({ where: { serviceId: id, professionalId: pro.id } });
  if (used > 0) redirect('/painel/servicos?erro=em-uso');
  await prisma.service.deleteMany({ where: { id, professionalId: pro.id } });
  revalidatePath('/painel/servicos');
  redirect('/painel/servicos');
}

// ---- Availability ---------------------------------------------------------

export async function addAvailability(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  const weekdays = formData.getAll('weekday').map((v) => Number(v));
  const start = str(formData, 'start');
  const end = str(formData, 'end');
  if (weekdays.length === 0) redirect('/painel/horarios?erro=dia');

  const existing = await prisma.availability.findMany({ where: { professionalId: pro.id } });
  const current = existing.map((a) => ({ weekday: a.weekday, start: a.startTime, end: a.endTime }));

  const toCreate = [];
  for (const weekday of new Set(weekdays)) {
    const window = { weekday, start, end };
    if (validateWindow(window)) redirect('/painel/horarios?erro=horario');
    if (windowsConflict(current, window)) redirect('/painel/horarios?erro=conflito');
    toCreate.push({ professionalId: pro.id, weekday, startTime: start, endTime: end });
  }
  await prisma.availability.createMany({ data: toCreate });
  revalidatePath('/painel/horarios');
  redirect('/painel/horarios');
}

export async function removeAvailability(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  await prisma.availability.deleteMany({
    where: { id: str(formData, 'id'), professionalId: pro.id },
  });
  revalidatePath('/painel/horarios');
}

// ---- Blocks ---------------------------------------------------------------

export async function addBlock(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  const startsAt = localInputToUtc(str(formData, 'start'), pro.timezone);
  const endsAt = localInputToUtc(str(formData, 'end'), pro.timezone);
  const parsed = blockSchema.safeParse({ reason: str(formData, 'reason') || undefined });
  if (!startsAt || !endsAt || !parsed.success || startsAt >= endsAt) {
    redirect('/painel/horarios?erro=bloqueio');
  }
  await prisma.block.create({
    data: { professionalId: pro.id, startsAt, endsAt, reason: parsed.data.reason ?? null },
  });
  revalidatePath('/painel/horarios');
  redirect('/painel/horarios');
}

export async function removeBlock(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  await prisma.block.deleteMany({ where: { id: str(formData, 'id'), professionalId: pro.id } });
  revalidatePath('/painel/horarios');
}

// ---- Appointments ---------------------------------------------------------

const STATUSES = ['CONFIRMED', 'CANCELLED', 'NO_SHOW', 'DONE'] as const;

export async function setAppointmentStatus(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  const status = STATUSES.find((s) => s === str(formData, 'status'));
  if (!status) return;
  const appointment = await prisma.appointment.findFirst({
    where: {
      id: str(formData, 'id'),
      professionalId: pro.id,
      status: { in: ['SCHEDULED', 'CONFIRMED'] },
    },
  });
  if (!appointment) return;
  if (
    (status === 'DONE' || status === 'NO_SHOW') &&
    !canMarkOutcome(new Date(), appointment.startsAt)
  )
    return;
  await prisma.appointment.update({ where: { id: appointment.id }, data: { status } });
  revalidatePath('/painel', 'layout');
}

/** Phase 1 reminder: logs the action and opens the professional's own WhatsApp (wa.me). */
export async function sendReminder(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  const a = await prisma.appointment.findFirst({
    where: {
      id: str(formData, 'id'),
      professionalId: pro.id,
      status: { in: ['SCHEDULED', 'CONFIRMED'] },
      startsAt: { gt: new Date() },
    },
    include: { client: true },
  });
  if (!a) redirect('/painel');

  const text = buildReminderText({
    clientName: a.client.name,
    professionalName: pro.name,
    start: a.startsAt,
    timezone: pro.timezone,
    link: `${appUrl()}/c/${deriveAppointmentToken(a.id)}`,
  });
  await prisma.messageLog.create({
    data: {
      appointmentId: a.id,
      type: 'reminder_manual',
      channel: 'WHATSAPP_MANUAL',
      status: 'SENT',
    },
  });
  redirect(buildWhatsAppLink(a.client.phone, text));
}

// ---- Settings, clients and account ------------------------------------------

export async function updateSettings(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  const parsed = settingsSchema.safeParse({
    name: str(formData, 'name'),
    timezone: str(formData, 'timezone'),
    cancelNoticeHours: str(formData, 'cancelNoticeHours'),
    bookingNoticeHours: str(formData, 'bookingNoticeHours'),
    maxHorizonDays: str(formData, 'maxHorizonDays'),
  });
  if (!parsed.success) redirect('/painel/configuracoes?erro=dados');
  const d = parsed.data;
  await prisma.professional.update({
    where: { id: pro.id },
    data: {
      name: d.name,
      timezone: d.timezone,
      minCancelNoticeMin: d.cancelNoticeHours * 60,
      minBookingNoticeMin: d.bookingNoticeHours * 60,
      maxHorizonDays: d.maxHorizonDays,
    },
  });
  revalidatePath('/painel', 'layout');
  redirect('/painel/configuracoes?ok=1');
}

/** Adds a client by hand. No reminder consent is recorded: only the client can give it when booking. */
export async function createClient(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  const parsed = clientSchema.safeParse({
    name: str(formData, 'name'),
    phone: str(formData, 'phone'),
    email: str(formData, 'email'),
  });
  const phone = parsed.success ? normalizePhone(parsed.data.phone) : null;
  if (!parsed.success || !phone) redirect('/painel/clientes?erro=dados');
  const email = parsed.data.email || null;
  await prisma.client.upsert({
    where: { professionalId_phone: { professionalId: pro.id, phone } },
    update: { name: parsed.data.name, ...(email ? { email } : {}) },
    create: { professionalId: pro.id, name: parsed.data.name, phone, email },
  });
  revalidatePath('/painel/clientes');
  redirect('/painel/clientes?ok=novo');
}

/** LGPD erasure: removes the client and, by cascade, their appointments and message logs. */
export async function deleteClient(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  await prisma.client.deleteMany({ where: { id: str(formData, 'id'), professionalId: pro.id } });
  revalidatePath('/painel/clientes');
  redirect('/painel/clientes?ok=1');
}

export async function deleteAccount(formData: FormData): Promise<void> {
  const pro = await requireProfessional();
  if (pro.handle === DEMO_HANDLE) redirect('/painel/configuracoes?erro=demo');
  if (str(formData, 'confirm').trim().toLowerCase() !== pro.handle) {
    redirect('/painel/configuracoes?erro=confirmacao');
  }
  await endSession();
  await prisma.professional.delete({ where: { id: pro.id } });
  redirect('/?conta=excluida');
}
