import { expect, test } from '@playwright/test';
import { DateTime } from 'luxon';
import { Pool } from 'pg';
import { generateToken, hashToken } from '../lib/tokens';

const TZ = 'America/Sao_Paulo';
const handle = `e2e-${Math.random().toString(36).slice(2, 8)}`;
// Plain SQL: Playwright loads TS as CommonJS, which cannot import the generated Prisma client.
const db = new Pool({ connectionString: process.env.DATABASE_URL });

// A day 8 days ahead, so the 24h cancellation window is respected.
const day = DateTime.now().setZone(TZ).plus({ days: 8 }).startOf('day');
const dayKey = day.toFormat('yyyy-MM-dd');
let proId = '';
let sessionToken = '';

let serviceId = '';

test.beforeAll(async () => {
  const pro = await db.query(
    `insert into "Professional"(id, name, handle, email, timezone)
     values (gen_random_uuid(), 'Prof E2E', $1, $2, $3) returning id`,
    [handle, `${handle}@example.com`, TZ],
  );
  proId = pro.rows[0].id;
  const svc = await db.query(
    `insert into "Service"(id, "professionalId", name, "durationMin")
     values (gen_random_uuid(), $1, 'Sessão E2E', 60) returning id`,
    [proId],
  );
  serviceId = svc.rows[0].id;
  await db.query(
    `insert into "Availability"(id, "professionalId", weekday, "startTime", "endTime")
     values (gen_random_uuid(), $1, $2, '09:00', '12:00')`,
    [proId, day.weekday],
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

test('client books, professional sees it, client confirms and cancels', async ({
  page,
  context,
  baseURL,
}) => {
  // 1. Client books through the public page.
  await page.goto(`/p/${handle}`);
  await page.getByRole('link', { name: 'Sessão E2E' }).click();
  // The chosen day may fall in next month: open it directly, as a link from the calendar would.
  await page.goto(`/p/${handle}?servico=${serviceId}&dia=${dayKey}`);
  await expect(page.locator(`a[aria-current="date"][href*="dia=${dayKey}"]`)).toBeVisible();
  await page.getByRole('link', { name: '10:00' }).click();
  await page.getByLabel('Seu nome').fill('Maria E2E');
  await page.getByLabel(/WhatsApp \(com DDD\)/).fill('(11) 91234-5678');
  await page.getByLabel(/Aceito receber lembretes/).check();
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click();
  await expect(page.getByRole('heading', { name: 'Horário reservado' })).toBeVisible();
  const clientLink = await page.locator('a[href^="/c/"]').getAttribute('href');
  expect(clientLink).toBeTruthy();

  // 2. The slot is gone for the next person.
  await page.goto(`/p/${handle}?servico=${serviceId}&dia=${dayKey}`);
  await expect(page.getByRole('link', { name: '10:00' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: '09:00' })).toBeVisible();

  // 3. The professional sees the appointment in the panel.
  const proPage = await context.newPage();
  await context.addCookies([
    { name: 'session', value: sessionToken, url: baseURL ?? 'http://localhost:3000' },
  ]);
  await proPage.goto(`/painel/agenda?dia=${dayKey}`);
  await expect(proPage.getByRole('article').getByText('Maria E2E')).toBeVisible();
  await expect(
    proPage.getByText('Aguardando').or(proPage.getByText('Agendado')).first(),
  ).toBeVisible();

  // 4. The client confirms through the unique link.
  const clientPage = await context.newPage();
  await clientPage.goto(clientLink!);
  await clientPage.getByRole('button', { name: 'Confirmar presença' }).click();
  await expect(clientPage.getByText('Presença confirmada')).toBeVisible();
  await proPage.reload();
  await expect(proPage.getByText('Confirmado', { exact: true })).toBeVisible();

  // 5. The client cancels; the professional sees it and the slot is free again.
  await clientPage.getByRole('link', { name: 'Cancelar' }).click();
  await clientPage.getByRole('button', { name: 'Sim, cancelar' }).click();
  await expect(clientPage.getByText('Agendamento cancelado')).toBeVisible();
  await proPage.reload();
  await expect(proPage.getByText('Cancelado', { exact: true })).toBeVisible();
  await page.goto(`/p/${handle}?servico=${serviceId}&dia=${dayKey}`);
  await expect(page.getByRole('link', { name: '10:00' })).toBeVisible();
});

test('invalid client link shows a not-found page', async ({ page }) => {
  const res = await page.goto('/c/token-que-nao-existe');
  expect(res?.status()).toBe(404);
});
