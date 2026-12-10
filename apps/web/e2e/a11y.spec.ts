import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { Pool } from 'pg';
import { generateToken, hashToken } from '../lib/tokens';

const handle = `a11y-${Math.random().toString(36).slice(2, 8)}`;
const db = new Pool({ connectionString: process.env.DATABASE_URL });
let proId = '';
let sessionToken = '';
let serviceId = '';

test.beforeAll(async () => {
  const pro = await db.query(
    `insert into "Professional"(id, name, handle, email, timezone)
     values (gen_random_uuid(), 'Prof A11y', $1, $2, 'America/Sao_Paulo') returning id`,
    [handle, `${handle}@example.com`],
  );
  proId = pro.rows[0].id;
  const svc = await db.query(
    `insert into "Service"(id, "professionalId", name, "durationMin")
     values (gen_random_uuid(), $1, 'Sessão A11y', 60) returning id`,
    [proId],
  );
  serviceId = svc.rows[0].id;
  // Free times every day, so the public calendar has days to show.
  await db.query(
    `insert into "Availability"(id, "professionalId", weekday, "startTime", "endTime")
     select gen_random_uuid(), $1, d, '09:00', '12:00' from generate_series(1, 7) d`,
    [proId],
  );
  sessionToken = generateToken();
  await db.query(
    `insert into "Session"(id, "professionalId", "tokenHash", "expiresAt")
     values (gen_random_uuid(), $1, $2, now() + interval '1 hour')`,
    [proId, hashToken(sessionToken)],
  );
});

test.afterAll(async () => {
  await db.query(`delete from "Professional" where id = $1`, [proId]);
  await db.end();
});

const PUBLIC = ['/', '/entrar', '/cadastro', '/entrar?enviado=1', '/privacidade', '/termos'];
const PAINEL = [
  '/painel',
  '/painel/agenda',
  '/painel/agenda?vista=semana',
  '/painel/agenda?vista=mes',
  '/painel/servicos',
  '/painel/horarios',
  '/painel/clientes',
  '/painel/configuracoes',
];

for (const [device, viewport] of [
  ['celular', { width: 360, height: 780 }],
  ['computador', { width: 1300, height: 800 }],
] as const) {
  test.describe(`acessibilidade (${device})`, () => {
    test.use({ viewport });

    test('páginas públicas não têm violações do axe nem rolagem lateral', async ({ page }) => {
      const inicio = encodeURIComponent(new Date(Date.now() + 3 * 86_400_000).toISOString());
      const urls = [
        ...PUBLIC,
        `/p/${handle}`,
        `/p/${handle}?servico=${serviceId}`,
        `/p/${handle}/confirmar?servico=${serviceId}&inicio=${inicio}`,
      ];
      for (const url of urls) {
        await page.goto(url);
        const result = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'])
          .analyze();
        expect(result.violations.map((v) => `${url}: ${v.id}`)).toEqual([]);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `rolagem lateral em ${url}`).toBeLessThanOrEqual(1);
      }
    });

    test('painel não tem violações do axe nem rolagem lateral', async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        { name: 'session', value: sessionToken, url: baseURL ?? 'http://localhost:3000' },
      ]);
      for (const url of PAINEL) {
        await page.goto(url);
        const result = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'])
          .analyze();
        expect(result.violations.map((v) => `${url}: ${v.id}`)).toEqual([]);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `rolagem lateral em ${url}`).toBeLessThanOrEqual(1);
      }
    });
  });
}
