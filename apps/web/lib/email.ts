import { Resend } from 'resend';

/** Sends a plain-text email. Without RESEND_API_KEY (local dev) it is printed to the console. */
export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') throw new Error('RESEND_API_KEY is not set');
    console.log(`
[dev] E-mail para ${to}
Assunto: ${subject}
${text}
`);
    return;
  }
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error('EMAIL_FROM is not set');
  const { error } = await new Resend(apiKey).emails.send({ from, to, subject, text });
  if (error) throw new Error(`Failed to send email: ${error.message}`);
}

export async function sendMagicLink(email: string, url: string): Promise<void> {
  await sendEmail(
    email,
    'Seu link de acesso à Agenda',
    `Olá!

Clique para entrar: ${url}

O link vale por 15 minutos e só pode ser usado uma vez. Se você não pediu, ignore este e-mail.`,
  );
}
