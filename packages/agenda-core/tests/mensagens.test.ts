import { describe, expect, it } from 'vitest';
import { buildReminderText, buildWhatsAppLink } from '../src/mensagens';

const input = {
  clientName: 'Maria',
  professionalName: 'Dra. Ana',
  start: new Date('2026-03-02T17:00:00Z'),
  timezone: 'America/Sao_Paulo',
  link: 'https://app.example/c/abc123',
};

describe('buildReminderText', () => {
  it('contains name, professional, date, time and link', () => {
    const text = buildReminderText(input);
    expect(text).toContain('Olá, Maria!');
    expect(text).toContain('Dra. Ana');
    expect(text).toContain('02/03/2026');
    expect(text).toContain('14:00');
    expect(text).toContain('https://app.example/c/abc123');
  });

  it('never leaks forbidden fields even if the caller passes extras', () => {
    const polluted = { ...input, reason: 'ansiedade', notes: 'diagnóstico X', service: 'Terapia' };
    const text = buildReminderText(polluted);
    for (const forbidden of ['ansiedade', 'diagnóstico', 'Terapia']) {
      expect(text).not.toContain(forbidden);
    }
  });
});

describe('buildWhatsAppLink', () => {
  it('builds a wa.me link with encoded text and digits-only phone', () => {
    const url = buildWhatsAppLink('+55 (11) 91234-5678', 'Olá & tchau');
    expect(url).toBe('https://wa.me/5511912345678?text=Ol%C3%A1%20%26%20tchau');
  });
  it('rejects phones that are not E.164-like', () => {
    expect(() => buildWhatsAppLink('abc', 'x')).toThrow();
    expect(() => buildWhatsAppLink('123', 'x')).toThrow();
  });
});
