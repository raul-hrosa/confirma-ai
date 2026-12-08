import { DateTime } from 'luxon';

/**
 * Only these fields may ever reach a reminder. Reason, notes, service type or any health
 * data are deliberately not part of the input (see CLAUDE.md, personal data rule).
 */
export interface ReminderInput {
  clientName: string;
  professionalName: string;
  start: Date;
  timezone: string;
  link: string;
}

export function buildReminderText(input: ReminderInput): string {
  const local = DateTime.fromJSDate(input.start, { zone: input.timezone });
  if (!local.isValid) throw new RangeError('Invalid start or timezone');
  const date = local.toFormat('dd/MM/yyyy');
  const time = local.toFormat('HH:mm');
  return (
    `Olá, ${input.clientName}! Lembrando do seu horário com ${input.professionalName} ` +
    `em ${date} às ${time}.\nConfirme ou cancele aqui: ${input.link}`
  );
}

export function buildWhatsAppLink(phone: string, text: string): string {
  const digits = phone.replace(/[\s()+-]/g, '');
  if (!/^\d{10,15}$/.test(digits)) throw new RangeError('Invalid phone number');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
