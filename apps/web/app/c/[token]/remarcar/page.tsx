import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { DateTime } from 'luxon';
import { rescheduleAppointment } from '@/app/actions/cliente';
import { describeLink, findByToken } from '@/lib/appointment-link';
import { listFreeSlotsByDay } from '@/lib/booking';

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ dia?: string; erro?: string }>;
};

export default async function Remarcar({ params, searchParams }: Props) {
  const { token } = await params;
  const { dia, erro } = await searchParams;
  const a = await findByToken(token);
  if (!a) notFound();
  const { state, canChange } = describeLink(a);
  if (state !== 'open' || !canChange)
    redirect(`/c/${token}?erro=${state === 'open' ? 'prazo' : 'encerrado'}`);

  const pro = a.professional;
  const byDay = await listFreeSlotsByDay(pro, a.service.durationMin, new Date(), a.id);
  const days = [...byDay.keys()];
  const selected = dia && byDay.has(dia) ? dia : undefined;
  const times = selected ? (byDay.get(selected) ?? []) : [];
  const label = (k: string) =>
    DateTime.fromISO(k, { zone: pro.timezone }).setLocale('pt-BR').toFormat('ccc, dd/MM');

  return (
    <main>
      <h1>Remarcar</h1>
      {erro === 'ocupado' && (
        <p className="error" role="alert">
          Esse horário não está mais disponível. Escolha outro.
        </p>
      )}
      <h2>Escolha o dia</h2>
      {days.length === 0 ? (
        <p>Não há horários livres nos próximos dias.</p>
      ) : (
        <div className="chips">
          {days.map((d) => (
            <Link
              key={d}
              className="chip"
              href={`/c/${token}/remarcar?dia=${d}`}
              aria-current={d === selected ? 'true' : undefined}
            >
              {label(d)}
            </Link>
          ))}
        </div>
      )}
      {selected && (
        <>
          <h2>Escolha o horário</h2>
          <form action={rescheduleAppointment} className="chips">
            <input type="hidden" name="token" value={token} />
            {times.map((t) => (
              <button
                key={t.toISOString()}
                type="submit"
                name="inicio"
                value={t.toISOString()}
                className="chip chipbtn"
              >
                {DateTime.fromJSDate(t, { zone: pro.timezone }).toFormat('HH:mm')}
              </button>
            ))}
          </form>
        </>
      )}
      <p>
        <Link href={`/c/${token}`}>Voltar</Link>
      </p>
    </main>
  );
}
