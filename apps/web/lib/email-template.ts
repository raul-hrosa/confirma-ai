export type EmailContent = {
  /** Short heading, also used as the hidden preview text. */
  title: string;
  /** Opening paragraph under the heading. */
  intro: string;
  /** Optional label/value pairs shown in a summary box (e.g. client, service, time). */
  rows?: { label: string; value: string }[];
  /** Optional call to action. */
  button?: { label: string; url: string };
  /** Small print under the button. */
  footnote?: string;
};

const BRAND = '#1f4fd8';
const INK = '#0e1630';
const MUTED = '#5b6480';
const BG = '#f1f3f9';
const SOFT = '#e6ecfd';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Plain-text twin of the HTML email, for clients that do not render HTML. */
export function renderEmailText(c: EmailContent): string {
  const parts = [c.title, '', c.intro];
  if (c.rows?.length) parts.push('', ...c.rows.map((r) => `${r.label}: ${r.value}`));
  if (c.button) parts.push('', `${c.button.label}: ${c.button.url}`);
  if (c.footnote) parts.push('', c.footnote);
  return parts.join('\n');
}

/**
 * Transactional email layout: one centered card, brand header, optional summary box and button.
 * Table based with inline styles because email clients ignore most modern CSS. Every value is
 * escaped. Contains only what the caller passes in (never health data).
 */
export function renderEmailHtml(c: EmailContent): string {
  const rows = (c.rows ?? [])
    .map(
      (r) => `<tr>
<td style="padding:6px 0;color:${MUTED};font-size:14px;width:96px;vertical-align:top">${escapeHtml(r.label)}</td>
<td style="padding:6px 0;color:${INK};font-size:15px;font-weight:600">${escapeHtml(r.value)}</td>
</tr>`,
    )
    .join('');
  const summary = rows
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0;background:${SOFT};border-radius:12px"><tr><td style="padding:12px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr></table>`
    : '';
  const button = c.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 0"><tr><td style="background:${BRAND};border-radius:10px"><a href="${escapeHtml(c.button.url)}" style="display:inline-block;padding:14px 28px;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none">${escapeHtml(c.button.label)}</a></td></tr></table>
<p style="margin:16px 0 0;color:${MUTED};font-size:13px;line-height:1.5">Se o botão não abrir, copie este endereço no navegador:<br><a href="${escapeHtml(c.button.url)}" style="color:${BRAND};word-break:break-all">${escapeHtml(c.button.url)}</a></p>`
    : '';
  const foot = c.footnote
    ? `<p style="margin:24px 0 0;color:${MUTED};font-size:13px;line-height:1.5">${escapeHtml(c.footnote)}</p>`
    : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(c.title)}</title>
</head>
<body style="margin:0;padding:0;background:${BG}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(c.intro)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG}">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding:0 4px 16px;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:800;color:${BRAND}">Confirma</td></tr>
<tr><td style="background:#ffffff;border-radius:16px;padding:32px 28px;font-family:Arial,Helvetica,sans-serif;color:${INK}">
<h1 style="margin:0;font-size:24px;line-height:1.25;color:${INK}">${escapeHtml(c.title)}</h1>
<p style="margin:12px 0 0;font-size:16px;line-height:1.55;color:${INK}">${escapeHtml(c.intro)}</p>
${summary}
${button}
${foot}
</td></tr>
<tr><td style="padding:16px 4px 0;font-family:Arial,Helvetica,sans-serif;color:${MUTED};font-size:12px;line-height:1.5">Você recebeu este e-mail porque alguém usou este endereço no Confirma.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
