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
type Status = keyof typeof STATUS_LABEL;

const HOUR_PX = 60;
const BASE = '/painel/agenda';

export default async function Agenda({ searchParams }: Props) {
  const pro = await requireProfessional();
  const { dia, vista } = await searchParams;
  const zone = pro.timezone;
  const today = todayLocal(zone);
  const date = dia && DateTime.fromISO(dia, { zone }).isValid ? dia : today;
  const view: 'dia' | 'semana' | 'mes' =
    vista === 'semana' ? 'semana' : vista === 'mes' ? 'mes' : 'dia';
  const day = DateTime.fromISO(date, { zone }).setLocale('pt-BR');

  const week = weekRange(date, zone);
  if (!week) return null;
  // Month grid: weeks starting on Sunday that cover the whole month.
  const monthStart = day.startOf('month');
  const gridStart = monthStart.minus({ days: monthStart.weekday % 7 });
  const monthEnd = day.endOf('month');
  const gridEnd = monthEnd
    .plus({ days: 6 - (monthEnd.weekday % 7) })
    .startOf('day')
    .plus({ days: 1 });
  const from = view === 'mes' ? gridStart.toJSDate() : week.start;
  const to = view === 'mes' ? gridEnd.toJSDate() : week.end;

  const now = new Date();
  const [all, upcoming] = await Promise.all([
    prisma.appointment.findMany({
      where: { professionalId: pro.id, startsAt: { gte: from, lt: to } },
      include: { client: true, service: true },
      orderBy: { startsAt: 'asc' },
    }),
    view === 'dia'
      ? prisma.appointment.findMany({
          where: {
            professionalId: pro.id,
            startsAt: { gte: now },
            status: { in: ['SCHEDULED', 'CONFIRMED'] },
          },
          include: { client: true, service: true },
          orderBy: { startsAt: 'asc' },
          take: 40,
        })
      : Promise.resolve([]),
  ]);

  const local = (d: Date) => DateTime.fromJSDate(d, { zone }).setLocale('pt-BR');
  const dayKey = (d: Date) => local(d).toFormat('yyyy-MM-dd');
  const isActive = (s: string) => s !== 'CANCELLED' && s !== 'NO_SHOW';
  const q = (d: string, v = view) => `${BASE}?dia=${d}${v === 'dia' ? '' : `&vista=${v}`}`;

  const step =
    view === 'dia'
      ? shiftDate(date, 1)
      : view === 'semana'
        ? shiftDate(date, 7)
        : day.plus({ months: 1 }).startOf('month').toFormat('yyyy-MM-dd');
  const back =
    view === 'dia'
      ? shiftDate(date, -1)
      : view === 'semana'
        ? shiftDate(date, -7)
        : day.minus({ months: 1 }).startOf('month').toFormat('yyyy-MM-dd');

  const weekStart = DateTime.fromISO(week.days[0] ?? date, { zone }).setLocale('pt-BR');
  const weekEnd = weekStart.plus({ days: 6 });
  const title =
    view === 'dia'
      ? day.toFormat("cccc, dd 'de' LLLL")
      : view === 'semana'
        ? `${weekStart.toFormat('dd')} a ${weekEnd.toFormat("dd 'de' LLLL")}`
        : day.toFormat("LLLL 'de' yyyy");
  const heading =
    view === 'dia'
      ? date === today
        ? 'Hoje'
        : 'Agenda do dia'
      : view === 'semana'
        ? 'Semana'
        : 'Mês';

  return (
    <main className="m-main">
      <div className="m-pt">
        <div>
          <h1>{heading}</h1>
          <p className="m-cap">{title}</p>
        </div>
        <div className="m-tools">
          <div className="m-seg" role="group" aria-label="Período">
            <Link href={q(back)} aria-label="Anterior">
              <Icon name="left" />
            </Link>
            <Link href={q(today)}>Hoje</Link>
            <Link href={q(step)} aria-label="Próximo">
              <Icon name="right" />
            </Link>
          </div>
          <div className="m-seg" role="group" aria-label="Visualização">
            <Link href={q(date, 'dia')} aria-current={view === 'dia' ? 'true' : undefined}>
              Dia
            </Link>
            <Link href={q(date, 'semana')} aria-current={view === 'semana' ? 'true' : undefined}>
              Semana
            </Link>
            <Link href={q(date, 'mes')} aria-current={view === 'mes' ? 'true' : undefined}>
              Mês
            </Link>
          </div>
        </div>
      </div>

      {view === 'mes' ? (
        <MonthGrid
          all={all}
          zone={zone}
          today={today}
          month={day.month}
          start={gridStart}
          weeks={Math.round(gridEnd.diff(gridStart, 'days').days / 7)}
        />
      ) : view === 'semana' ? (
        <WeekGrid days={week.days} all={all} zone={zone} today={today} />
      ) : (
        <DayView
          date={date}
          zone={zone}
          now={now}
          all={all.filter((a) => dayKey(a.startsAt) === date)}
          week={week.days.map((d) => ({
            key: d,
            n: all.filter((a) => isActive(a.status) && dayKey(a.startsAt) === d).length,
          }))}
          upcoming={upcoming}
        />
      )}
    </main>
  );
}

type Appt = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  status: Status;
  client: { name: string; phone: string };
  service: { name: string };
};

function DayView({
  date,
  zone,
  now,
  all,
  week,
  upcoming,
}: {
  date: string;
  zone: string;
  now: Date;
  all: Appt[];
  week: { key: string; n: number }[];
  upcoming: Appt[];
}) {
  const local = (d: Date) => DateTime.fromJSDate(d, { zone }).setLocale('pt-BR');
  const dayKey = (d: Date) => local(d).toFormat('yyyy-MM-dd');
  const active = all.filter((a) => a.status !== 'CANCELLED' && a.status !== 'NO_SHOW');
  const next = upcoming[0];
  const toConfirm = upcoming.filter((a) => a.status === 'SCHEDULED').slice(0, 4);
  const maxPerDay = Math.max(1, ...week.map((d) => d.n));

  return (
    <div className="m-day-grid">
      <section className="m-card" aria-label="Atendimentos do dia">
        <div className="m-ch">
          <div>
            <h2>Agenda</h2>
            <p>{active.length} atendimento(s)</p>
          </div>
        </div>
        {all.length === 0 ? (
          <div className="m-blank">
            <Icon name="calendar" />
            <b>Nenhum atendimento neste dia</b>
            <span>Compartilhe seu link para receber agendamentos.</span>
          </div>
        ) : (
          all.map((a) => {
            const open = a.status === 'SCHEDULED' || a.status === 'CONFIRMED';
            const started = a.startsAt <= now;
            return (
              <article key={a.id} className={`m-row ${a.status}`}>
                <div className="m-wh">
                  <b>{local(a.startsAt).toFormat('HH:mm')}</b>
                  <span>{local(a.endsAt).toFormat('HH:mm')}</span>
                </div>
                <div className="m-who2">
                  <span className="m-ava">{initialsOf(a.client.name)}</span>
                  <div>
                    <b>{a.client.name}</b>
                    <span>
                      {a.service.name} · {formatPhone(a.client.phone)}
                    </span>
                  </div>
                </div>
                <span className={`m-pill ${a.status}`}>{STATUS_LABEL[a.status]}</span>
                {open && (
                  <div className="m-ra">
                    {!started && (
                      <form action={sendReminder}>
                        <input type="hidden" name="id" value={a.id} />
                        <button type="submit" className="m-mini sec">
                          <Icon name="chat" />
                          Enviar lembrete
                        </button>
                      </form>
                    )}
                    <form action={setAppointmentStatus}>
                      <input type="hidden" name="id" value={a.id} />
                      {a.status === 'SCHEDULED' && (
                        <button type="submit" name="status" value="CONFIRMED" className="m-mini">
                          <Icon name="check" />
                          Confirmar
                        </button>
                      )}
                      {started && (
                        <>
                          <button type="submit" name="status" value="DONE" className="m-mini">
                            Realizado
                          </button>
                          <button
                            type="submit"
                            name="status"
                            value="NO_SHOW"
                            className="m-mini sec"
                          >
                            Faltou
                          </button>
                        </>
                      )}
                      <button
                        type="submit"
                        name="status"
                        value="CANCELLED"
                        className="m-mini ghost"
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

      <aside className="m-stack" aria-label="Resumo">
        <section className="m-next" aria-label="Próximo atendimento">
          <span className="l">Próximo atendimento</span>
          {next ? (
            <>
              <b>{local(next.startsAt).toFormat('HH:mm')}</b>
              <span>{next.client.name}</span>
              <span className="s m-cap">
                {local(next.startsAt).toFormat('cccc, dd/MM')} · {next.service.name}
              </span>
            </>
          ) : (
            <span className="s">Sem atendimentos futuros.</span>
          )}
        </section>

        <section className="m-card">
          <div className="m-ch">
            <div>
              <h2>Semana</h2>
              <p>atendimentos por dia</p>
            </div>
          </div>
          <div className="m-wbars">
            {week.map((d) => {
              const dt = DateTime.fromISO(d.key, { zone }).setLocale('pt-BR');
              return (
                <Link
                  key={d.key}
                  href={`${BASE}?dia=${d.key}`}
                  className="m-wbar"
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

        <section className="m-card">
          <div className="m-ch">
            <h2>Precisam de confirmação</h2>
          </div>
          {toConfirm.length === 0 ? (
            <p className="m-note">Nenhum atendimento aguardando.</p>
          ) : (
            toConfirm.map((a) => (
              <Link key={a.id} href={`${BASE}?dia=${dayKey(a.startsAt)}`} className="m-mrow">
                <span className="m-ava">{initialsOf(a.client.name)}</span>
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
  );
}

function MonthGrid({
  all,
  zone,
  today,
  month,
  start,
  weeks,
}: {
  all: Appt[];
  zone: string;
  today: string;
  month: number;
  start: DateTime;
  weeks: number;
}) {
  const local = (d: Date) => DateTime.fromJSDate(d, { zone }).setLocale('pt-BR');
  const shown = all.filter((a) => a.status !== 'CANCELLED');
  const dows = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  return (
    <section className="m-cal" aria-label="Calendário do mês" tabIndex={0}>
      <div className="m-cal-in">
        <div className="m-dow" aria-hidden="true">
          {dows.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        {Array.from({ length: weeks }, (_, w) => (
          <div key={w} className="m-wk">
            {Array.from({ length: 7 }, (_, d) => {
              const dt = start.plus({ days: w * 7 + d });
              const key = dt.toFormat('yyyy-MM-dd');
              const evs = shown.filter((a) => local(a.startsAt).toFormat('yyyy-MM-dd') === key);
              const isToday = key === today;
              return (
                <Link
                  key={key}
                  href={`${BASE}?dia=${key}`}
                  className={`m-md${dt.month === month ? '' : ' out'}${isToday ? ' today' : ''}`}
                  aria-label={`${dt.setLocale('pt-BR').toFormat("cccc, dd 'de' LLLL")}: ${evs.length} atendimento(s)`}
                >
                  {isToday && <span className="t">Hoje</span>}
                  <div className="n">{dt.day}</div>
                  {evs.slice(0, 3).map((a) => (
                    <div key={a.id} className={`m-ev ${a.status}`}>
                      <b>{local(a.startsAt).toFormat('HH:mm')}</b>
                      <span>{a.client.name}</span>
                    </div>
                  ))}
                  {evs.length > 3 && <div className="m-more">+{evs.length - 3} mais</div>}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

function WeekGrid({
  days,
  all,
  zone,
  today,
}: {
  days: string[];
  all: Appt[];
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
    <section className="m-card m-week" aria-label="Calendário da semana" tabIndex={0}>
      <div className="m-week-in">
        <div className="m-wh-head">
          <span />
          {days.map((d) => {
            const dt = DateTime.fromISO(d, { zone }).setLocale('pt-BR');
            return (
              <Link
                key={d}
                href={`${BASE}?dia=${d}`}
                className={d === today ? 'today' : undefined}
                aria-label={dt.toFormat("cccc, dd 'de' LLLL")}
              >
                <small>{dt.toFormat('ccc').replace('.', '')}</small>
                <b>{dt.toFormat('dd')}</b>
              </Link>
            );
          })}
        </div>
        <div className="m-wbody" style={{ height: hours.length * HOUR_PX }}>
          <div className="m-gutter">
            {hours.map((h) => (
              <span key={h} style={{ height: HOUR_PX }}>
                {String(h).padStart(2, '0')}:00
              </span>
            ))}
          </div>
          {days.map((d) => (
            <div key={d} className={d === today ? 'm-col today' : 'm-col'}>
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
                      href={`${BASE}?dia=${d}`}
                      className={`m-block ${a.status}`}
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
      </div>
    </section>
  );
}
