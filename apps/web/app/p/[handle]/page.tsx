import Link from 'next/link';
import { DateTime } from 'luxon';
import { listFreeSlotsByDay } from '@/lib/booking';
import { prisma } from '@/lib/db';
import { getPublicProfessional } from '@/lib/public';

type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ servico?: string; dia?: string; erro?: string }>;
};

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export default async function PaginaPublica({ params, searchParams }: Props) {
  const { handle } = await params;
  const { servico, dia, erro } = await searchParams;
  const pro = await getPublicProfessional(handle);
  const base = `/p/${pro.handle}`;

  const services = await prisma.service.findMany({
    where: { professionalId: pro.id, active: true },
    orderBy: { name: 'asc' },
  });
  const service = services.find((s) => s.id === servico);

  const byDay = service ? await listFreeSlotsByDay(pro, service.durationMin) : null;
  const days = byDay ? [...byDay.keys()] : [];
  const selectedDay = dia && byDay?.has(dia) ? dia : undefined;
  const times = selectedDay ? (byDay?.get(selectedDay) ?? []) : [];

  const dayLabel = (key: string) =>
    DateTime.fromISO(key, { zone: pro.timezone }).setLocale('pt-BR').toFormat('ccc, dd/MM');

  return (
    <main>
      <h1>{pro.name}</h1>
      <p className="hint">Agende o seu horário em poucos toques.</p>

      {erro === 'ocupado' && (
        <p className="error" role="alert">
          Esse horário acabou de ser reservado por outra pessoa. Escolha outro abaixo.
        </p>
      )}

      <h2>1. Escolha o serviço</h2>
      {services.length === 0 ? (
        <p>Este profissional ainda não configurou os serviços.</p>
      ) : (
        <ul className="list">
          {services.map((s) => (
            <li key={s.id}>
              <Link
                href={`${base}?servico=${s.id}`}
                aria-current={s.id === service?.id ? 'true' : undefined}
              >
                <strong>{s.name}</strong>
              </Link>
              <span className="hint">
                {s.durationMin} min{s.priceCents != null && ` · ${brl.format(s.priceCents / 100)}`}
              </span>
            </li>
          ))}
        </ul>
      )}

      {service && (
        <>
          <h2>2. Escolha o dia</h2>
          {days.length === 0 ? (
            <p>Não há horários livres nos próximos dias.</p>
          ) : (
            <div className="chips">
              {days.map((d) => (
                <Link
                  key={d}
                  className="chip"
                  href={`${base}?servico=${service.id}&dia=${d}`}
                  aria-current={d === selectedDay ? 'true' : undefined}
                >
                  {dayLabel(d)}
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {service && selectedDay && (
        <>
          <h2>3. Escolha o horário</h2>
          <div className="chips">
            {times.map((t) => (
              <Link
                key={t.toISOString()}
                className="chip"
                href={`${base}/confirmar?servico=${service.id}&inicio=${encodeURIComponent(t.toISOString())}`}
              >
                {DateTime.fromJSDate(t, { zone: pro.timezone }).toFormat('HH:mm')}
              </Link>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
