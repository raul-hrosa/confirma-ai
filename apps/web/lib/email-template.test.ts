import { describe, expect, it } from 'vitest';
import { escapeHtml, renderEmailHtml, renderEmailText } from './email-template';

const base = {
  title: 'Novo agendamento',
  intro: 'Um cliente marcou um horário.',
  rows: [{ label: 'Cliente', value: 'Maria Silva' }],
  button: { label: 'Abrir agenda', url: 'https://app.example.com/painel?a=1&b=2' },
  footnote: 'Ignore se não foi você.',
};

describe('email template', () => {
  it('escapes every interpolated value', () => {
    const html = renderEmailHtml({
      ...base,
      title: '<script>x</script>',
      rows: [{ label: 'Cliente', value: '"><img src=x onerror=1>' }],
    });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(escapeHtml(`a&b<c>"d'`)).toBe('a&amp;b&lt;c&gt;&quot;d&#39;');
  });

  it('renders the button link with an escaped url', () => {
    expect(renderEmailHtml(base)).toContain('href="https://app.example.com/painel?a=1&amp;b=2"');
  });

  it('omits summary and button when not given', () => {
    const html = renderEmailHtml({ title: 'Oi', intro: 'Texto' });
    expect(html).not.toContain('<a href');
    expect(html).not.toContain('background:#e6ecfd');
  });

  it('builds a plain-text twin with the raw url', () => {
    const text = renderEmailText(base);
    expect(text).toContain('Cliente: Maria Silva');
    expect(text).toContain('Abrir agenda: https://app.example.com/painel?a=1&b=2');
  });
});
