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
