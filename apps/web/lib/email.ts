import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { renderEmailHtml, renderEmailText, type EmailContent } from './email-template';

/**
 * Sends a plain-text email. Order: SMTP (SMTP_HOST, e.g. a personal Gmail with an app password,
 * meant for demos), then Resend (RESEND_API_KEY). With neither (local dev) it is printed to the console.
 */
export async function sendEmail(
  to: string,
  subject: string,
  text: string,
  html?: string,
): Promise<void> {
  const host = process.env.SMTP_HOST;
  if (host) {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!user || !pass) throw new Error('SMTP_USER and SMTP_PASS are required with SMTP_HOST');
    const port = Number(process.env.SMTP_PORT ?? 465);
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    await transport.sendMail({ from: process.env.EMAIL_FROM ?? user, to, subject, text, html });
    return;
  }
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
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to,
    subject,
    text,
    ...(html ? { html } : {}),
  });
  if (error) throw new Error(`Failed to send email: ${error.message}`);
}

/** Sends a branded email (HTML plus plain-text fallback) built from structured content. */
export async function sendTemplatedEmail(
  to: string,
  subject: string,
  content: EmailContent,
): Promise<void> {
  await sendEmail(to, subject, renderEmailText(content), renderEmailHtml(content));
}

export async function sendMagicLink(email: string, url: string): Promise<void> {
  await sendTemplatedEmail(email, 'Seu link de acesso ao Confirma', {
    title: 'Seu link de acesso',
    intro: 'Toque no botão para entrar no Confirma. Não precisa de senha.',
    button: { label: 'Entrar no Confirma', url },
    footnote:
      'O link vale por 15 minutos e só pode ser usado uma vez. Se você não pediu, ignore este e-mail.',
  });
}
