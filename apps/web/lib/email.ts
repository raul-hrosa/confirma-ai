import { Resend } from 'resend';

/** Sends the magic link. Without RESEND_API_KEY (local dev) the link is printed to the console. */
export async function sendMagicLink(email: string, url: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') throw new Error('RESEND_API_KEY is not set');
    console.log(`\n[dev] Link de acesso para ${email}:\n${url}\n`);
    return;
  }
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error('EMAIL_FROM is not set');
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to: email,
    subject: 'Seu link de acesso à Agenda',
    text: `Olá!\n\nClique para entrar: ${url}\n\nO link vale por 15 minutos e só pode ser usado uma vez. Se você não pediu, ignore este e-mail.`,
  });
  if (error) throw new Error(`Failed to send email: ${error.message}`);
}
