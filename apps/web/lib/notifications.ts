import 'server-only';
import { DateTime } from 'luxon';
import { sendTemplatedEmail } from './email';
import { prisma } from './db';
import { Prisma } from './generated/prisma/client';
import { appUrl } from './auth';
import { deriveAppointmentToken } from './tokens';

type Kind = 'new_booking_pro' | 'cancelled_pro' | 'rescheduled_pro';

const SUBJECT: Record<Kind, string> = {
  new_booking_pro: 'Novo agendamento',
  cancelled_pro: 'Agendamento cancelado',
  rescheduled_pro: 'Agendamento remarcado',
};

/**
 * Records the intent to send in MessageLog before sending. The unique idempotencyKey makes a second
 * (or concurrent) call lose the race, so a message is never sent twice. Returns false if already claimed.
 */
async function claimSend(appointmentId: string, type: string, key: string): Promise<boolean> {
  try {
    await prisma.messageLog.create({
      data: { appointmentId, type, channel: 'EMAIL', idempotencyKey: key },
    });
    return true;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return false;
    throw e;
  }
}

async function markResult(key: string, error?: unknown): Promise<void> {
  await prisma.messageLog.update({
    where: { idempotencyKey: key },
    data: error
      ? {
          status: 'FAILED',
          error: error instanceof Error ? error.message.slice(0, 300) : 'unknown',
        }
      : { status: 'SENT' },
  });
}

const INTRO: Record<Kind, string> = {
  new_booking_pro: 'Um cliente marcou um horário com você.',
  cancelled_pro: 'Um cliente cancelou o horário.',
  rescheduled_pro: 'Um cliente remarcou o horário.',
};

/**
 * Emails the professional about a change. Logged and idempotent per (kind, appointment, start):
 * calling it twice for the same event sends once. Never throws: a mail failure must not break
 * the client's booking. The text carries no health data, only name, service, date and time.
 */
export async function notifyProfessional(kind: Kind, appointmentId: string): Promise<void> {
  try {
    const a = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { professional: true, client: true, service: true },
    });
    if (!a) return;

    const key = `${kind}:${a.id}:${a.startsAt.toISOString()}`;
    if (!(await claimSend(a.id, kind, key))) return; // already sent

    const when = DateTime.fromJSDate(a.startsAt, { zone: a.professional.timezone })
      .setLocale('pt-BR')
      .toFormat("cccc, dd/MM 'às' HH:mm");
    try {
      await sendTemplatedEmail(a.professional.email, `${SUBJECT[kind]}: ${a.client.name}`, {
        title: SUBJECT[kind],
        intro: INTRO[kind],
        rows: [
          { label: 'Cliente', value: a.client.name },
          { label: 'Serviço', value: a.service.name },
          { label: 'Horário', value: when },
        ],
        button: { label: 'Abrir minha agenda', url: `${appUrl()}/painel/agenda` },
      });
      await markResult(key);
    } catch (e) {
      await markResult(key, e);
    }
  } catch (e) {
    console.error('notifyProfessional failed', e);
  }
}

type ClientKind = 'booking_confirmed_client' | 'reminder_client';

/**
 * Emails the client, only if they left an e-mail. The confirmation is sent right after booking;
 * the reminder additionally requires the reminder consent. Text carries the professional's name,
 * service, date, time and the private link to cancel or reschedule. No health data. Idempotent
 * per (kind, appointment, start) and never throws.
 */
export async function notifyClient(kind: ClientKind, appointmentId: string): Promise<boolean> {
  try {
    const a = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { professional: true, client: true, service: true },
    });
    if (!a?.client.email || a.status === 'CANCELLED') return false;
    if (kind === 'reminder_client' && !a.client.reminderConsentAt) return false;

    const key = `${kind}:${a.id}:${a.startsAt.toISOString()}`;
    if (!(await claimSend(a.id, kind, key))) return false;

    const when = DateTime.fromJSDate(a.startsAt, { zone: a.professional.timezone })
      .setLocale('pt-BR')
      .toFormat("cccc, dd/MM 'às' HH:mm");
    const link = `${appUrl()}/c/${encodeURIComponent(deriveAppointmentToken(a.id))}`;
    const reminder = kind === 'reminder_client';
    try {
      await sendTemplatedEmail(
        a.client.email,
        reminder
          ? `Lembrete: ${when} com ${a.professional.name}`
          : `Agendamento confirmado com ${a.professional.name}`,
        {
          title: reminder ? 'Lembrete do seu horário' : 'Agendamento confirmado',
          intro: reminder
            ? `Seu horário com ${a.professional.name} está chegando.`
            : `Seu horário com ${a.professional.name} está reservado.`,
          rows: [
            { label: 'Profissional', value: a.professional.name },
            { label: 'Serviço', value: a.service.name },
            { label: 'Horário', value: when },
          ],
          button: { label: 'Ver, cancelar ou remarcar', url: link },
          footnote: 'Guarde este e-mail: o botão acima é o seu acesso ao agendamento.',
        },
      );
      await markResult(key);
      return true;
    } catch (e) {
      await markResult(key, e);
      return false;
    }
  } catch (e) {
    console.error('notifyClient failed', e);
    return false;
  }
}

/**
 * Sends the e-mail reminder for every active appointment that starts within `windowHours` and
 * whose client left an e-mail and consented. Safe to run as often as you like (idempotent).
 * Returns how many were sent.
 */
export async function sendDueReminders(now = new Date(), windowHours = 24): Promise<number> {
  const until = new Date(now.getTime() + windowHours * 3_600_000);
  const due = await prisma.appointment.findMany({
    where: {
      status: { in: ['SCHEDULED', 'CONFIRMED'] },
      startsAt: { gt: now, lte: until },
      client: { email: { not: null }, reminderConsentAt: { not: null } },
    },
    select: { id: true },
    take: 200,
  });
  let sent = 0;
  for (const { id } of due) if (await notifyClient('reminder_client', id)) sent++;
  return sent;
}
