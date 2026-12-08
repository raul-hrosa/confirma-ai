'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { consumeMagicLink, endSession, issueMagicLink, startSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Prisma } from '@/lib/generated/prisma/client';
import { createRateLimiter } from '@/lib/rate-limit';
import { loginSchema, signupSchema } from '@/lib/validation';

const ipLimiter = createRateLimiter(10, 15 * 60_000);

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

/** Same response whether or not the email exists, so accounts cannot be enumerated. */
export async function requestLogin(formData: FormData): Promise<void> {
  if (!ipLimiter(await clientIp())) redirect('/entrar?erro=muitas');
  const parsed = loginSchema.safeParse({ email: formData.get('email') });
  if (!parsed.success) redirect('/entrar?erro=email');

  const professional = await prisma.professional.findUnique({
    where: { email: parsed.data.email },
    select: { id: true },
  });
  if (professional && !(await issueMagicLink(parsed.data.email))) redirect('/entrar?erro=muitas');
  redirect('/entrar?enviado=1');
}

export async function signUp(formData: FormData): Promise<void> {
  if (!ipLimiter(await clientIp())) redirect('/cadastro?erro=muitas');
  const parsed = signupSchema.safeParse({
    name: formData.get('name'),
    handle: formData.get('handle'),
    email: formData.get('email'),
  });
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0] ?? 'dados');
    redirect(`/cadastro?erro=${field}`);
  }

  const { name, handle, email } = parsed.data;
  const existing = await prisma.professional.findUnique({ where: { email }, select: { id: true } });
  if (!existing) {
    try {
      await prisma.professional.create({ data: { name, handle, email } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        redirect('/cadastro?erro=handle-em-uso');
      }
      throw e;
    }
  }
  // Existing accounts just get a login link, with the same response as a new one.
  if (!(await issueMagicLink(email))) redirect('/cadastro?erro=muitas');
  redirect('/cadastro?enviado=1');
}

export async function verifyLogin(formData: FormData): Promise<void> {
  const token = String(formData.get('token') ?? '');
  const email = token ? await consumeMagicLink(token) : null;
  if (!email) redirect('/entrar?erro=link');
  const professional = await prisma.professional.findUnique({ where: { email } });
  if (!professional) redirect('/entrar?erro=link');
  await startSession(professional.id);
  redirect('/painel');
}

export async function logout(): Promise<void> {
  await endSession();
  redirect('/entrar');
}
