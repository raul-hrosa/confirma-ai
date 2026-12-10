import Link from 'next/link';
import { DateTime } from 'luxon';
import { sendReminder, setAppointmentStatus } from '@/app/actions/painel';
import { Icon, initialsOf } from '@/components/icons';
import { shiftDate, todayLocal, weekRange } from '@/lib/agenda-range';
import { requireProfessional } from '@/lib/auth-guard';
import { prisma } from '@/lib/db';
import { formatPhone } from '@/lib/format';

type Props = { searchParams: Promise<{ dia?: string; vista?: string }> };

const STATUS_LABEL = {
  SCHEDULED: 'Agendado',
  CONFIRMED: 'Confirmado',
  CANCELLED: 'Cancelado',
  NO_SHOW: 'Faltou',
  DONE: 'Realizado',
} as const;

const HOUR_PX = 60;

function hoursLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

export default async function Painel({ searchParams }: Props) {
  const pro = await requireProfessional();
  const { dia, vista } = await searchParams;
  const zone = pro.timezone;
  const today = todayLocal(zone);
  const valid = dia && DateTime.fromISO(dia, { zone }).isValid;
  const date = valid ? dia : today;
  const week = vista === 'semana';
  const range = weekRange(date, zone);
  if (!range) return null;

  const now = new Date();
  const [all, upcoming] = await Promise.all([
    prisma.appointment.findMany({
      where: { professionalId: pro.id, startsAt: { gte: range.start, lt: range.end } },
      include: { client: true, service: true },
      orderBy: { startsAt: 'asc' },
    }),
    prisma.appointment.findMany({
      where: {
        professionalId: pro.id,
        startsAt: { gte: now },
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
      },
      include: { client: true, service: true },
      orderBy: { startsAt: 'asc' },
      take: 40,
    }),
  ]);

  const local = (d: Date) => DateTime.fromJSDate(d, { zone }).setLocale('pt-BR');
  const dayKey = (d: Date) => local(d).toFormat('yyyy-MM-dd');
  const isActive = (s: string) => s !== 'CANCELLED' && s !== 'NO_SHOW';

  const scope = week ? all : all.filter((a) => dayKey(a.startsAt) === date);
  const active = scope.filter((a) => isActive(a.status));
  const pending = active.filter((a) => a.status === 'SCHEDULED');
  const confirmedN = active.filter((a) => a.status === 'CONFIRMED' || a.status === 'DONE').length;
  const rate = active.length ? Math.round((confirmedN / active.length) * 100) : null;
  const minutes = active.reduce(
    (n, a) => n + Math.round((a.endsAt.getTime() - a.startsAt.getTime()) / 60000),
    0,
  );

  const step = week ? 7 : 1;
  const q = (d: string) => `/painel?dia=${d}${week ? '&vista=semana' : ''}`;
  const heading = local(new Date(DateTime.fromISO(date, { zone }).toMillis()));
  const weekStart = DateTime.fromISO(range.days[0] ?? date, { zone }).setLocale('pt-BR');
  const weekEnd = weekStart.plus({ days: 6 });
  const title = week
    ? `${weekStart.toFormat('dd')} a ${weekEnd.toFormat("dd 'de' LLLL")}`
    : heading.toFormat("cccc, dd 'de' LLLL");

  const next = upcoming[0];
  const toConfirm = upcoming.filter((a) => a.status === 'SCHEDULED').slice(0, 4);
  const perDay = range.days.map((d) => ({
    key: d,
    n: all.filter((a) => isActive(a.status) && dayKey(a.startsAt) === d).length,
  }));
  const maxPerDay = Math.max(1, ...perDay.map((d) => d.n));

  return (
    <main className="wide">
      <div className="page-title">
        <div>
          <h1>{week ? 'Semana' : date === today ? 'Hoje' : 'Agenda do dia'}</h1>
          <p className="hint cap">{title}</p>
        </div>
        <div className="tools">
          <div className="seg" role="group" aria-label="Período">
            <Link href={q(shiftDate(date, -step))} aria-label="Anterior" className="icon">
              <Icon name="left" />
            </Link>
            <Link href={q(today)}>Hoje</Link>
            <Link href={q(shiftDate(date, step))} aria-label="Próximo" className="icon">
              <Icon name="right" />
            </Link>
          </div>
          <div className="seg" role="group" aria-label="Visualização">
            <Link href={`/painel?dia=${date}`} aria-current={week ? undefined : 'true'}>
              Dia
            </Link>
            <Link
              href={`/painel?dia=${date}&vista=semana`}
              aria-current={week ? 'true' : undefined}
            >
              Semana
            </Link>
          </div>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi">
          <span className="kl">{week ? 'Atendimentos na semana' : 'Atendimentos no dia'}</span>
          <b>{active.length}</b>
          <span className="kf">
            {minutes ? `${hoursLabel(minutes)} agendadas` : 'Nada agendado'}
          </span>
        </div>
        <div className="kpi">
          <span className="kl">Aguardando confirmação</span>
          <b>{pending.length}</b>
          <span className="kf">{pending.length ? 'Envie um lembrete' : 'Tudo em dia'}</span>
        </div>
        <div className="kpi">
          <span className="kl">Taxa de confirmação</span>
          <b>{rate === null ? '-' : `${rate}%`}</b>
          <span className="meter" aria-hidden="true">
            <i style={{ width: `${rate ?? 0}%` }} />
          </span>
        </div>
        <div className="kpi">
          <span className="kl">Seu link</span>
          <b className="small">/p/{pro.handle}</b>
          <span className="kf">Coloque na bio do Instagram</span>
        </div>
      </div>

      {week ? (
        <WeekGrid days={range.days} all={all} zone={zone} today={today} />
      ) : (
        <div className="cols">
          <section className="panel">
            <div className="ph">
              <b>Agenda</b>
              <span>{active.length} atendimento(s)</span>
            </div>
            {scope.length === 0 ? (
              <div className="blank">
                <Icon name="calendar" />
                <b>Nenhum atendimento neste dia</b>
                <span>Compartilhe seu link para receber agendamentos.</span>
              </div>
            ) : (
              scope.map((a) => {
                const open = a.status === 'SCHEDULED' || a.status === 'CONFIRMED';
                const started = a.startsAt <= now;
                return (
                  <article key={a.id} className={`row ${a.status}`}>
                    <div className="when">
                      <b>{local(a.startsAt).toFormat('HH:mm')}</b>
                      <span>{local(a.endsAt).toFormat('HH:mm')}</span>
                    </div>
                    <div className="who">
                      <div className="av sm">{initialsOf(a.client.name)}</div>
                      <div>
                        <b>{a.client.name}</b>
                        <span>
                          {a.service.name} · {formatPhone(a.client.phone)}
                        </span>
                      </div>
                    </div>
                    <span className={`badge ${a.status}`}>{STATUS_LABEL[a.status]}</span>
                    {open && (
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
                            <button type="submit" name="status" value="CONFIRMED" className="mini">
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
                            className="mini ghost"
                          >
                            Cancelar
                          </button>
                        </form>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </section>

          <aside className="rail" aria-label="Resumo">
            <section className="next">
              <span className="kl">Próximo atendimento</span>
              {next ? (
                <>
                  <b>{local(next.startsAt).toFormat('HH:mm')}</b>
                  <span className="nm">{next.client.name}</span>
                  <span className="sv cap">
                    {local(next.startsAt).toFormat('cccc, dd/MM')} · {next.service.name}
                  </span>
                </>
              ) : (
                <span className="sv">Sem atendimentos futuros.</span>
              )}
            </section>

            <section className="panel">
              <div className="ph">
                <b>Semana</b>
                <span>atendimentos por dia</span>
              </div>
              <div className="bars">
                {perDay.map((d) => {
                  const dt = DateTime.fromISO(d.key, { zone }).setLocale('pt-BR');
                  return (
                    <Link
                      key={d.key}
                      href={`/painel?dia=${d.key}`}
                      className="bar"
                      aria-current={d.key === date ? 'true' : undefined}
                      aria-label={`${dt.toFormat('cccc, dd/MM')}: ${d.n} atendimento(s)`}
                    >
                      <em>{d.n}</em>
                      <i style={{ height: `${Math.max(6, (d.n / maxPerDay) * 100)}%` }} />
                      <small>{dt.toFormat('ccc').replace('.', '')}</small>
                    </Link>
                  );
                })}
              </div>
            </section>

            <section className="panel">
              <div className="ph">
                <b>Precisam de confirmação</b>
              </div>
              {toConfirm.length === 0 ? (
                <p className="hint" style={{ padding: '0 1rem 1rem', margin: 0 }}>
                  Nenhum atendimento aguardando.
                </p>
              ) : (
                toConfirm.map((a) => (
                  <Link key={a.id} href={`/painel?dia=${dayKey(a.startsAt)}`} className="mini-row">
                    <div className="av sm">{initialsOf(a.client.name)}</div>
                    <span>
                      <b>{a.client.name}</b>
                      <small>{local(a.startsAt).toFormat("ccc, dd/MM 'às' HH:mm")}</small>
                    </span>
                    <Icon name="right" />
                  </Link>
                ))
              )}
            </section>
          </aside>
        </div>
      )}
    </main>
  );
}

type WeekAppt = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  status: keyof typeof STATUS_LABEL;
  client: { name: string };
  service: { name: string };
};

function WeekGrid({
  days,
  all,
  zone,
  today,
}: {
  days: string[];
  all: WeekAppt[];
  zone: string;
  today: string;
}) {
  const local = (d: Date) => DateTime.fromJSDate(d, { zone });
  const mins = (d: Date) => local(d).hour * 60 + local(d).minute;
  const shown = all.filter((a) => a.status !== 'CANCELLED' && a.status !== 'NO_SHOW');
  const first = Math.min(8, ...shown.map((a) => Math.floor(mins(a.startsAt) / 60)));
  const last = Math.max(19, ...shown.map((a) => Math.ceil(mins(a.endsAt) / 60)));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);

  return (
    <section className="panel cal" aria-label="Calendário da semana">
      <div className="cal-head">
        <span />
        {days.map((d) => {
          const dt = DateTime.fromISO(d, { zone }).setLocale('pt-BR');
          return (
            <Link
              key={d}
              href={`/painel?dia=${d}`}
              className={d === today ? 'today' : undefined}
              aria-label={dt.toFormat("cccc, dd 'de' LLLL")}
            >
              <small>{dt.toFormat('ccc').replace('.', '')}</small>
              <b>{dt.toFormat('dd')}</b>
            </Link>
          );
        })}
      </div>
      <div className="cal-body" style={{ height: hours.length * HOUR_PX }}>
        <div className="gutter">
          {hours.map((h) => (
            <span key={h} style={{ height: HOUR_PX }}>
              {String(h).padStart(2, '0')}:00
            </span>
          ))}
        </div>
        {days.map((d) => (
          <div key={d} className={d === today ? 'col today' : 'col'}>
            {hours.map((h) => (
              <i key={h} style={{ height: HOUR_PX }} />
            ))}
            {shown
              .filter((a) => local(a.startsAt).toFormat('yyyy-MM-dd') === d)
              .map((a) => {
                const top = ((mins(a.startsAt) - first * 60) / 60) * HOUR_PX;
                const h = Math.max(28, ((mins(a.endsAt) - mins(a.startsAt)) / 60) * HOUR_PX - 3);
                return (
                  <Link
                    key={a.id}
                    href={`/painel?dia=${d}`}
                    className={`ev-block ${a.status}`}
                    style={{ top, height: h }}
                    title={`${a.client.name}, ${a.service.name}`}
                  >
                    <b>{a.client.name}</b>
                    <span>
                      {local(a.startsAt).toFormat('HH:mm')} · {a.service.name}
                    </span>
                  </Link>
                );
              })}
          </div>
        ))}
      </div>
    </section>
  );
}
