/**
 * Creates (or recreates) the demonstration account "demo" with plenty of FAKE data:
 * services, hours, 48 clients and ~two months of appointments in every status.
 * Safe to run again: it wipes only the "demo" professional and rebuilds it.
 * Run: pnpm db:demo
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { DateTime } from 'luxon';
import { PrismaClient } from '../apps/web/lib/generated/prisma/client';
import { deriveAppointmentToken, hashToken } from '../apps/web/lib/tokens';

const ZONE = 'America/Sao_Paulo';
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Small deterministic generator, so the demo looks the same every time.
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;

const FIRST = [
  'Maria',
  'João',
  'Ana',
  'Carlos',
  'Fernanda',
  'Paulo',
  'Juliana',
  'Rafael',
  'Camila',
  'Lucas',
  'Beatriz',
  'Pedro',
  'Larissa',
  'Gustavo',
  'Patrícia',
  'Rodrigo',
];
const LAST = [
  'Silva',
  'Souza',
  'Oliveira',
  'Santos',
  'Pereira',
  'Lima',
  'Costa',
  'Almeida',
  'Ribeiro',
  'Martins',
  'Carvalho',
  'Gomes',
];
const SERVICES = [
  { name: 'Consulta inicial', durationMin: 60, priceCents: 18000, w: 2 },
  { name: 'Retorno', durationMin: 40, priceCents: 12000, w: 5 },
  { name: 'Avaliação', durationMin: 50, priceCents: 15000, w: 2 },
  { name: 'Sessão de 50 min', durationMin: 50, priceCents: 16000, w: 4 },
  { name: 'Orientação online', durationMin: 30, priceCents: 9000, w: 2 },
];

async function main() {
  await prisma.professional.deleteMany({ where: { handle: 'demo' } });
  const pro = await prisma.professional.create({
    data: {
      name: 'Helena Demonstração',
      handle: 'demo',
      email: 'demo@confirma.invalid',
      timezone: ZONE,
    },
  });

  const services = await Promise.all(
    SERVICES.map((s) =>
      prisma.service.create({
        data: {
          professionalId: pro.id,
          name: s.name,
          durationMin: s.durationMin,
          priceCents: s.priceCents,
        },
      }),
    ),
  );
  const weight = SERVICES.map((s) => s.w);
  const pickService = () => {
    let r = rand() * weight.reduce((a, b) => a + b, 0);
    for (let i = 0; i < weight.length; i++) {
      r -= weight[i]!;
      if (r <= 0) return services[i]!;
    }
    return services[0]!;
  };

  const windows = [
    ...[1, 2, 3, 4, 5].flatMap((weekday) => [
      { weekday, startTime: '09:00', endTime: '12:00' },
      { weekday, startTime: '14:00', endTime: '18:00' },
    ]),
    { weekday: 6, startTime: '09:00', endTime: '12:00' },
  ];
  await prisma.availability.createMany({
    data: windows.map((w) => ({ professionalId: pro.id, ...w })),
  });

  const clients = [];
  const used = new Set<string>();
  for (let i = 0; clients.length < 48; i++) {
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    if (used.has(name)) continue;
    used.add(name);
    const n = clients.length;
    clients.push(
      await prisma.client.create({
        data: {
          professionalId: pro.id,
          name,
          phone: `+55119${String(55000000 + n * 137).padStart(8, '0')}`,
          email:
            rand() < 0.4
              ? `${name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(' ', '.')}@exemplo.com`
              : null,
          reminderConsentAt: rand() < 0.7 ? new Date() : null,
        },
      }),
    );
  }

  const now = DateTime.now().setZone(ZONE);
  const today = now.startOf('day');
  // A recess in about ten days and one past holiday: no appointments, and blocks on the calendar.
  const recessStart = today.plus({ days: 10 });
  const recessEnd = today.plus({ days: 13 });
  const holiday = today.minus({ days: 20 });
  await prisma.block.createMany({
    data: [
      {
        professionalId: pro.id,
        startsAt: recessStart.toJSDate(),
        endsAt: recessEnd.toJSDate(),
        reason: 'Recesso',
      },
      {
        professionalId: pro.id,
        startsAt: holiday.toJSDate(),
        endsAt: holiday.plus({ days: 1 }).toJSDate(),
        reason: 'Feriado',
      },
    ],
  });

  const rows = [];
  for (let d = -60; d <= 21; d++) {
    const day = today.plus({ days: d });
    if (day.weekday === 7) continue;
    if (day >= recessStart && day < recessEnd) continue;
    if (day.equals(holiday)) continue;
    const hours = windows
      .filter((w) => w.weekday === day.weekday)
      .flatMap((w) => {
        const from = Number(w.startTime.slice(0, 2));
        const to = Number(w.endTime.slice(0, 2));
        return Array.from({ length: to - from }, (_, i) => from + i);
      });
    const busy = d >= 0 && d <= 2 ? 0.8 : 0.5;
    for (const h of hours) {
      if (rand() > busy) continue;
      const service = pickService();
      const startsAt = day.set({ hour: h, minute: 0 });
      const past = startsAt < now;
      const r = rand();
      const status = past
        ? r < 0.8
          ? 'DONE'
          : r < 0.88
            ? 'NO_SHOW'
            : 'CANCELLED'
        : r < 0.55
          ? 'CONFIRMED'
          : r < 0.95
            ? 'SCHEDULED'
            : 'CANCELLED';
      const id = randomUUID();
      rows.push({
        id,
        professionalId: pro.id,
        clientId: pick(clients).id,
        serviceId: service.id,
        startsAt: startsAt.toJSDate(),
        endsAt: startsAt.plus({ minutes: service.durationMin }).toJSDate(),
        status: status as 'DONE' | 'NO_SHOW' | 'CANCELLED' | 'CONFIRMED' | 'SCHEDULED',
        tokenHash: hashToken(deriveAppointmentToken(id)),
      });
    }
  }
  await prisma.appointment.createMany({ data: rows });
  console.log(
    `Conta de demonstração pronta: ${clients.length} clientes, ${rows.length} agendamentos.`,
  );
  console.log('Página pública: /p/demo');
}

main().finally(() => prisma.$disconnect());
