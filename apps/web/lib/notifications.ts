import 'server-only';
import { DateTime } from 'luxon';
import { sendTemplatedEmail } from './email';
import { prisma } from './db';
import { Prisma } from './generated/prisma/client';
import { appUrl } from './auth';

type Kind = 'new_booking_pro' | 'cancelled_pro' | 'rescheduled_pro';

const SUBJECT: Record<Kind, string> = {
  new_booking_pro: 'Novo agendamento',
  cancelled_pro: 'Agendamento cancelado',
  rescheduled_pro: 'Agendamento remarcado',
};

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
    try {
      await prisma.messageLog.create({
        data: { appointmentId: a.id, type: kind, channel: 'EMAIL', idempotencyKey: key },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return; // already sent
      throw e;
    }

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
        button: { label: 'Abrir minha agenda', url: `${appUrl()}/painel` },
      });
      await prisma.messageLog.update({ where: { idempotencyKey: key }, data: { status: 'SENT' } });
    } catch (e) {
      await prisma.messageLog.update({
        where: { idempotencyKey: key },
        data: { status: 'FAILED', error: e instanceof Error ? e.message.slice(0, 300) : 'unknown' },
      });
    }
  } catch (e) {
    console.error('notifyProfessional failed', e);
  }
}
