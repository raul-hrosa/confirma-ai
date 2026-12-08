import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { rescheduleAppointment } from '@/app/actions/cliente';
import { describeLink, findByToken } from '@/lib/appointment-link';
import { Icon } from '@/components/icons';
import { Shell } from '@/components/shell';
import { DayStrip, TimeGroups } from '@/components/slots';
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

  return (
    <Shell title="Remarcar" subtitle={`${a.service.name} com ${pro.name}`} proName={pro.name}>
      {erro === 'ocupado' && (
        <p className="error" role="alert">
          Esse horário não está mais disponível. Escolha outro.
        </p>
      )}
      <h2>Escolha o novo horário</h2>
      <p className="hint">O horário atual só muda quando você escolher um novo.</p>
      {days.length === 0 ? (
        <p className="empty">Não há horários livres nos próximos dias.</p>
      ) : (
        <DayStrip
          days={days}
          selected={selected}
          zone={pro.timezone}
          href={(d) => `/c/${token}/remarcar?dia=${d}`}
        />
      )}
      {selected && (
        <TimeGroups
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
              className="tm"
            >
              {label}
            </button>
          )}
        />
      )}
      <Link className="btn out" href={`/c/${token}`}>
        <Icon name="left" />
        Voltar
      </Link>
    </Shell>
  );
}
