import Link from 'next/link';
import { DateTime } from 'luxon';
import { sendReminder, setAppointmentStatus } from '@/app/actions/painel';
import { Icon, initialsOf } from '@/components/icons';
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

  const active = appointments.filter((a) => a.status !== 'CANCELLED' && a.status !== 'NO_SHOW');
  const confirmed = active.filter((a) => a.status === 'CONFIRMED').length;
  const pending = active.filter((a) => a.status === 'SCHEDULED').length;

  return (
    <main className="wide">
      <div className="page-title">
        <div>
          <h1>{week ? 'Agenda da semana' : date === today ? 'Agenda de hoje' : 'Agenda do dia'}</h1>
          <p className="hint">
            {week
              ? `Semana de ${heading.startOf('week').toFormat('dd/MM')}`
              : heading.toFormat("cccc, dd 'de' LLLL")}
          </p>
        </div>
        <div className="seg" role="group" aria-label="Período">
          <Link href={q(shiftDate(date, -step))}>← Anterior</Link>
          <Link href={q(today)}>Hoje</Link>
          <Link href={q(shiftDate(date, step))}>Próximo →</Link>
        </div>
        <Link
          className="mini sec"
          href={week ? `/painel?dia=${date}` : `/painel?dia=${date}&vista=semana`}
        >
          {week ? 'Ver dia' : 'Ver semana'}
        </Link>
      </div>

      <div className="stats">
        <div className="stat">
          <b>{active.length}</b>
          <span>{week ? 'na semana' : 'no dia'}</span>
        </div>
        <div className="stat">
          <b>{confirmed}</b>
          <span>confirmados</span>
        </div>
        <div className="stat">
          <b>{pending}</b>
          <span>a confirmar</span>
        </div>
      </div>
      <div className="linkbox">
        <Icon name="link" />
        Seu link público: /p/{pro.handle}
      </div>

      {sections.map((day) => {
        const items = appointments.filter(
          (a) =>
            DateTime.fromJSDate(a.startsAt, { zone: pro.timezone }).toFormat('yyyy-MM-dd') === day,
        );
        return (
          <section key={day}>
            {week && (
              <div className="dayhead">
                <b>
                  {DateTime.fromISO(day, { zone: pro.timezone })
                    .setLocale('pt-BR')
                    .toFormat('cccc, dd/MM')}
                </b>
                <span>{items.length} atendimento(s)</span>
              </div>
            )}
            {items.length === 0 ? (
              <p className="empty" style={{ marginTop: '1rem' }}>
                Nenhum atendimento. Compartilhe seu link para receber agendamentos.
              </p>
            ) : (
              <div style={{ marginTop: '1rem' }}>
                {items.map((a) => {
                  const isActive = a.status === 'SCHEDULED' || a.status === 'CONFIRMED';
                  const started = a.startsAt <= now;
                  return (
                    <div key={a.id} className="ev">
                      <div className="t">
                        {DateTime.fromJSDate(a.startsAt, { zone: pro.timezone }).toFormat('HH:mm')}
                      </div>
                      <div className={`c ${a.status}`}>
                        <div className="top">
                          <div className="av sm">{initialsOf(a.client.name)}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="n">{a.client.name}</div>
                            <div className="m">
                              {a.service.name} · {a.client.phone}
                            </div>
                          </div>
                          <span className={`badge ${a.status}`}>{STATUS_LABEL[a.status]}</span>
                        </div>
                        {isActive && (
                          <div className="acts">
                            {!started && (
                              <form action={sendReminder}>
                                <input type="hidden" name="id" value={a.id} />
                                <button type="submit" className="mini sec">
                                  <Icon name="chat" />
                                  Enviar lembrete
                                </button>
                              </form>
                            )}
                            <form action={setAppointmentStatus}>
                              <input type="hidden" name="id" value={a.id} />
                              {a.status === 'SCHEDULED' && (
                                <button
                                  type="submit"
                                  name="status"
                                  value="CONFIRMED"
                                  className="mini"
                                >
                                  <Icon name="check" />
                                  Confirmar
                                </button>
                              )}
                              {started && (
                                <>
                                  <button type="submit" name="status" value="DONE" className="mini">
                                    Realizado
                                  </button>
                                  <button
                                    type="submit"
                                    name="status"
                                    value="NO_SHOW"
                                    className="mini sec"
                                  >
                                    Faltou
                                  </button>
                                </>
                              )}
                              <button
                                type="submit"
                                name="status"
                                value="CANCELLED"
                                className="mini bad"
                              >
                                Cancelar
                              </button>
                            </form>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}
