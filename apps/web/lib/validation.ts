import { IANAZone } from 'luxon';
import { z } from 'zod';

/** Handles that would collide with app routes or look official. */
export const RESERVED_HANDLES = new Set([
  'p',
  'c',
  'api',
  'painel',
  'entrar',
  'cadastro',
  'auth',
  'admin',
  'sair',
  'termos',
  'privacidade',
  'suporte',
  'ajuda',
  'www',
  'demo',
]);

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/,
    'Use de 3 a 30 letras minúsculas, números ou hífen.',
  )
  .refine((h) => !h.includes('--'), 'Não use dois hífens seguidos.')
  .refine((h) => !RESERVED_HANDLES.has(h), 'Este apelido não está disponível.');

export const nameSchema = z.string().trim().min(2, 'Informe seu nome.').max(80);

export const signupSchema = z.object({
  name: nameSchema,
  handle: handleSchema,
  email: emailSchema,
});

export const loginSchema = z.object({ email: emailSchema });

/** "80", "80,5", "80.50" -> cents. Empty -> null (no price). Returns undefined if invalid. */
export function parsePriceToCents(input: string): number | null | undefined {
  const s = input.trim().replace(',', '.');
  if (s === '') return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return undefined;
  return Math.round(Number(s) * 100);
}

export const serviceSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome.').max(80),
  durationMin: z.coerce.number().int().min(5).max(480),
});

export const blockSchema = z.object({
  reason: z.string().trim().max(200).optional(),
});

export const settingsSchema = z.object({
  name: nameSchema,
  timezone: z.string().refine((tz) => IANAZone.isValidZone(tz), 'Fuso horário inválido.'),
  /** Hours of notice required to cancel or reschedule. */
  cancelNoticeHours: z.coerce.number().int().min(0).max(168),
  /** Minimum notice (hours) to accept a new booking. */
  bookingNoticeHours: z.coerce.number().int().min(0).max(168),
  maxHorizonDays: z.coerce.number().int().min(1).max(365),
});

/** Client added by hand by the professional. Only name, phone and an optional e-mail. */
export const clientSchema = z.object({
  name: nameSchema,
  phone: z.string().trim().min(8).max(25),
  email: z.union([z.literal(''), emailSchema]),
});
