import Link from 'next/link';
import { DateTime } from 'luxon';
import type { ReactNode } from 'react';
import { Icon } from './icons';

export function DayStrip({
  days,
  selected,
  zone,
  href,
}: {
  days: string[];
  selected?: string;
  zone: string;
  href: (day: string) => string;
}) {
  const first = days[0] ? DateTime.fromISO(days[0], { zone }).setLocale('pt-BR') : null;
  return (
    <>
      {first && (
        <p className="hint" style={{ margin: '0 0.15rem 0.5rem' }}>
          {first.toFormat('LLLL yyyy')}. Deslize para ver mais dias.
        </p>
      )}
      <div className="strip" role="group" aria-label="Dia">
        {days.map((d) => {
          const dt = DateTime.fromISO(d, { zone }).setLocale('pt-BR');
          return (
            <Link
              key={d}
              className="dc"
              href={href(d)}
              aria-current={d === selected ? 'true' : undefined}
              aria-label={dt.toFormat("cccc, dd 'de' LLLL")}
            >
              <small>{dt.toFormat('ccc')}</small>
              <b>{dt.toFormat('dd')}</b>
            </Link>
          );
        })}
      </div>
    </>
  );
}

const GROUPS: [string, (h: number) => boolean][] = [
  ['Manhã', (h) => h < 12],
  ['Tarde', (h) => h >= 12 && h < 18],
  ['Noite', (h) => h >= 18],
];

/** Times grouped by period of the day. `render` draws one time (link or submit button). */
export function TimeGroups({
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
  const groups = GROUPS.map(([name, f]) => ({
    name,
    items: times.filter((t) => f(hourOf(t))),
  })).filter((g) => g.items.length > 0);
  const body = groups.map((g) => (
    <div key={g.name}>
      <div className="grp">
        <Icon name="clock" />
        {g.name}
      </div>
      <div className="times">
        {g.items.map((t) => render(t, DateTime.fromJSDate(t, { zone }).toFormat('HH:mm')))}
      </div>
    </div>
  ));
  return <>{wrap ? wrap(body) : body}</>;
}
