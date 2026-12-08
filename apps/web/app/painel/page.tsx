import Link from 'next/link';
import { DateTime } from 'luxon';
import { sendReminder, setAppointmentStatus } from '@/app/actions/painel';
import { dayRange, shiftDate, todayLocal, weekRange } from '@/lib/agenda-range';
import { requireProfessional } from '@/lib/auth-guard';
import { prisma } from '@/lib/db';

type Props = { searchParams: Promise<{ dia?: string; vista?: string }> };

const STATUS_LABEL = {
  SCHEDULED: 'Agendado',
  CONFIRMED: 'Confirmado',
  CANCELLED: 'Cancelado',
  NO_SHOW: 'Faltou',
  DONE: 'Realizado',
} as const;

export default async function Painel({ searchParams }: Props) {
  const pro = await requireProfessional();
  const { dia, vista } = await searchParams;
  const today = todayLocal(pro.timezone);
  const date = dia && dayRange(dia, pro.timezone) ? dia : today;
  const week = vista === 'semana';
  const range = week ? weekRange(date, pro.timezone) : dayRange(date, pro.timezone);
  if (!range) return null;

  const appointments = await prisma.appointment.findMany({
    where: { professionalId: pro.id, startsAt: { gte: range.start, lt: range.end } },
    include: { client: true, service: true },
    orderBy: { startsAt: 'asc' },
  });

  const step = week ? 7 : 1;
  const q = (d: string) => `/painel?dia=${d}${week ? '&vista=semana' : ''}`;
  const heading = DateTime.fromISO(date, { zone: pro.timezone }).setLocale('pt-BR');
  const now = new Date();

  const sections: string[] = week ? (weekRange(date, pro.timezone)?.days ?? [date]) : [date];

  return (
    <main className="wide">
      <h1>{week ? 'Agenda da semana' : date === today ? 'Agenda de hoje' : 'Agenda do dia'}</h1>
      <nav className="painel" aria-label="Período">
        <Link href={q(shiftDate(date, -step))}>← Anterior</Link>
        <Link href={q(today)}>Hoje</Link>
        <Link href={q(shiftDate(date, step))}>Próximo →</Link>
        <Link href={week ? `/painel?dia=${date}` : `/painel?dia=${date}&vista=semana`}>
          {week ? 'Ver dia' : 'Ver semana'}
        </Link>
      </nav>
      <p className="hint">
        {week
          ? `Semana de ${heading.startOf('week').toFormat('dd/MM')}`
          : heading.toFormat("cccc, dd 'de' LLLL")}{' '}
        · link público: /p/{pro.handle}
      </p>

      {sections.map((day) => {
        const items = appointments.filter(
          (a) =>
            DateTime.fromJSDate(a.startsAt, { zone: pro.timezone }).toFormat('yyyy-MM-dd') === day,
        );
        return (
          <section key={day}>
            {week && (
              <h2>
                {DateTime.fromISO(day, { zone: pro.timezone })
                  .setLocale('pt-BR')
                  .toFormat('cccc, dd/MM')}
              </h2>
            )}
            {items.length === 0 ? (
              <p className="hint">Nenhum atendimento.</p>
            ) : (
              <ul className="list">
                {items.map((a) => {
                  const active = a.status === 'SCHEDULED' || a.status === 'CONFIRMED';
                  const started = a.startsAt <= now;
                  return (
                    <li key={a.id} className="appt">
                      <div>
                        <strong>
                          {DateTime.fromJSDate(a.startsAt, { zone: pro.timezone }).toFormat(
                            'HH:mm',
                          )}
                        </strong>{' '}
                        {a.client.name}
                        <div className="hint">
                          {a.service.name} · {a.client.phone} ·{' '}
                          <span className={`status ${a.status}`}>{STATUS_LABEL[a.status]}</span>
                        </div>
                      </div>
                      {active && !started && (
                        <form action={sendReminder}>
                          <input type="hidden" name="id" value={a.id} />
                          <button type="submit" className="link">
                            Enviar lembrete
                          </button>
                        </form>
                      )}
                      {active && (
                        <form action={setAppointmentStatus} className="actions">
                          <input type="hidden" name="id" value={a.id} />
                          {a.status === 'SCHEDULED' && (
                            <button type="submit" name="status" value="CONFIRMED" className="link">
                              Confirmar
                            </button>
                          )}
                          {started && (
                            <>
                              <button type="submit" name="status" value="DONE" className="link">
                                Realizado
                              </button>
                              <button type="submit" name="status" value="NO_SHOW" className="link">
                                Faltou
                              </button>
                            </>
                          )}
                          <button type="submit" name="status" value="CANCELLED" className="link">
                            Cancelar
                          </button>
                        </form>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </main>
  );
}
