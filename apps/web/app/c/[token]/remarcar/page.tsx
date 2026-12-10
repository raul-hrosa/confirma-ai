import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { rescheduleAppointment } from '@/app/actions/cliente';
import { Icon } from '@/components/icons';
import { PubCalendar, PubShell, PubTimes, ProCard, StepHead, pickMonth } from '@/components/pub';
import { describeLink, findByToken } from '@/lib/appointment-link';
import { listFreeSlotsByDay } from '@/lib/booking';
import { monthOf } from '@/lib/calendar';

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ dia?: string; mes?: string; erro?: string }>;
};

export default async function Remarcar({ params, searchParams }: Props) {
  const { token } = await params;
  const { dia, mes, erro } = await searchParams;
  const a = await findByToken(token);
  if (!a) notFound();
  const { state, canChange } = describeLink(a);
  if (state !== 'open' || !canChange)
    redirect(`/c/${token}?erro=${state === 'open' ? 'prazo' : 'encerrado'}`);

  const pro = a.professional;
  const byDay = await listFreeSlotsByDay(pro, a.service.durationMin, new Date(), a.id);
  const days = [...byDay.keys()];
  const chosen = dia && byDay.has(dia) ? dia : undefined;
  const month = pickMonth(mes, days, chosen);
  const selected = chosen ?? days.find((d) => monthOf(d) === month);
  const times = selected ? (byDay.get(selected) ?? []) : [];
  const base = `/c/${token}/remarcar`;

  return (
    <PubShell>
      <ProCard
        name={pro.name}
        title="Remarcar"
        subtitle={`${a.service.name} com ${pro.name}. O horário atual só muda quando você escolher um novo.`}
      />
      {erro === 'ocupado' && (
        <p className="pb-alert" role="alert">
          Esse horário não está mais disponível. Escolha outro.
        </p>
      )}
      <div className="pb-grid2" style={{ gridTemplateColumns: 'minmax(0,1fr) 320px' }}>
        <section className="pb-card" aria-label="Dia">
          <StepHead n={1}>Novo dia</StepHead>
          {days.length === 0 ? (
            <p className="pb-empty">Não há horários livres nos próximos dias.</p>
          ) : (
            <PubCalendar
              days={days}
              month={month}
              selected={selected}
              zone={pro.timezone}
              dayHref={(d) => `${base}?dia=${d}`}
              monthHref={(m) => `${base}?mes=${m}`}
            />
          )}
        </section>
        <section className="pb-card" aria-label="Horário">
          <StepHead n={2}>Novo horário</StepHead>
          {selected ? (
            <PubTimes
              times={times}
              zone={pro.timezone}
              wrap={(children) => (
                <form action={rescheduleAppointment}>
                  <input type="hidden" name="token" value={token} />
                  {children}
                </form>
              )}
              render={(t, label) => (
                <button
                  key={t.toISOString()}
                  type="submit"
                  name="inicio"
                  value={t.toISOString()}
                  className="pb-t"
                >
                  {label}
                </button>
              )}
            />
          ) : (
            <p className="pb-empty">Escolha um dia no calendário para ver os horários.</p>
          )}
          <Link className="pb-out" href={`/c/${token}`}>
            <Icon name="left" />
            Voltar
          </Link>
        </section>
      </div>
    </PubShell>
  );
}
