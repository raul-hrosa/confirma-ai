import { DateTime } from 'luxon';
import { Quicksand, Roboto } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '@/app/pub.css';
import { isMonth, monthGrid, monthOf, shiftMonth } from '@/lib/calendar';
import { Icon, initialsOf } from './icons';

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-roboto',
  display: 'swap',
});
const quicksand = Quicksand({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-quicksand',
  display: 'swap',
});

/** Client-facing pages: white top bar, content in loose cards on grey (same look as the panel). */
export function PubShell({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return (
    <div className={`pb ${roboto.variable} ${quicksand.variable}`}>
      <header className="pb-top">
        <div>
          <span className="pb-logo">
            <i>
              <Icon name="check" />
            </i>
            Confirma
          </span>
          <span className="pb-safe">
            <Icon name="shield" />
            <span>Sem cadastro e sem senha</span>
          </span>
        </div>
      </header>
      <main className={narrow ? 'pb-wrap pb-narrow' : 'pb-wrap'}>{children}</main>
    </div>
  );
}

export function ProCard({
  name,
  title,
  subtitle,
  badge,
}: {
  name: string;
  title?: string;
  subtitle?: string;
  badge?: ReactNode;
}) {
  return (
    <section className="pb-card pb-pro">
      <div className="pb-av" aria-hidden="true">
        {initialsOf(name)}
      </div>
      <div>
        <h1>{title ?? name}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {badge}
    </section>
  );
}

export function StepHead({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="pb-colh">
      <span className="n" aria-hidden="true">
        {n}
      </span>
      <h2>{children}</h2>
    </div>
  );
}

/**
 * Month grid. Days with free times are links (green dot); the rest are plain text.
 * `days` are the free days ("yyyy-MM-dd") in the professional's zone.
 */
export function PubCalendar({
  days,
  month,
  selected,
  zone,
  dayHref,
  monthHref,
}: {
  days: string[];
  month: string;
  selected?: string;
  zone: string;
  dayHref: (day: string) => string;
  monthHref: (month: string) => string;
}) {
  const free = new Set(days);
  const today = DateTime.now().setZone(zone).toFormat('yyyy-MM-dd');
  const grid = monthGrid(month, zone);
  const first = days[0] ? monthOf(days[0]) : month;
  const last = days[days.length - 1] ? monthOf(days[days.length - 1]!) : month;
  const prev = shiftMonth(month, -1, zone);
  const next = shiftMonth(month, 1, zone);
  const title = DateTime.fromISO(`${month}-01`, { zone }).setLocale('pt-BR').toFormat('LLLL yyyy');
  return (
    <>
      <div className="pb-calh">
        <h3 style={{ textTransform: 'capitalize' }}>{title}</h3>
        <div className="pb-arrows">
          {month > first ? (
            <Link href={monthHref(prev)} aria-label="Mês anterior">
              <Icon name="left" />
            </Link>
          ) : (
            <span aria-hidden="true">
              <Icon name="left" />
            </span>
          )}
          {month < last ? (
            <Link href={monthHref(next)} aria-label="Próximo mês">
              <Icon name="right" />
            </Link>
          ) : (
            <span aria-hidden="true">
              <Icon name="right" />
            </span>
          )}
        </div>
      </div>
      <div className="pb-dow" aria-hidden="true">
        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="pb-days">
        {Array.from({ length: grid.blanks }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {grid.days.map((d) => {
          const n = Number(d.slice(8));
          const cls = d === today ? 'pb-d today' : 'pb-d';
          const label = DateTime.fromISO(d, { zone })
            .setLocale('pt-BR')
            .toFormat("cccc, dd 'de' LLLL");
          return free.has(d) ? (
            <Link
              key={d}
              className={cls}
              href={dayHref(d)}
              aria-current={d === selected ? 'date' : undefined}
              aria-label={label}
            >
              {n}
              <i />
            </Link>
          ) : (
            <span key={d} className={cls} aria-label={`${label}, sem horários`}>
              {n}
              <i />
            </span>
          );
        })}
      </div>
      <div className="pb-legend">
        <span>
          <i /> Há horários livres
        </span>
        <span>
          <i className="hj" /> Hoje
        </span>
      </div>
    </>
  );
}

const PERIODS: [string, (h: number) => boolean][] = [
  ['Manhã', (h) => h < 12],
  ['Tarde', (h) => h >= 12 && h < 18],
  ['Noite', (h) => h >= 18],
];

/** Times of one day grouped by period. `render` draws a time (a link or a submit button). */
export function PubTimes({
  times,
  zone,
  render,
  wrap,
}: {
  times: Date[];
  zone: string;
  render: (t: Date, label: string) => ReactNode;
  wrap?: (children: ReactNode) => ReactNode;
}) {
  const hourOf = (t: Date) => DateTime.fromJSDate(t, { zone }).hour;
  const body = PERIODS.map(([name, test]) => ({
    name,
    items: times.filter((t) => test(hourOf(t))),
  }))
    .filter((g) => g.items.length > 0)
    .map((g) => (
      <div key={g.name}>
        <div className="pb-per">
          <Icon name="clock" />
          {g.name}
        </div>
        <div className="pb-times">
          {g.items.map((t) => render(t, DateTime.fromJSDate(t, { zone }).toFormat('HH:mm')))}
        </div>
      </div>
    ));
  return <>{wrap ? wrap(body) : body}</>;
}

/** Month shown for a page: the `mes` param, else the month of the chosen/first free day. */
export function pickMonth(mes: string | undefined, days: string[], selected?: string): string {
  if (isMonth(mes)) return mes;
  const ref = selected ?? days[0];
  return ref ? monthOf(ref) : DateTime.now().toFormat('yyyy-MM');
}
