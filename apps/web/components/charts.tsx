import type { DayPoint, StatStatus } from '@/lib/stats';

/** Bar sparkline. `on` is the index drawn in the brand color. */
export function MiniBars({ values, on }: { values: number[]; on: number }) {
  const max = Math.max(1, ...values);
  return (
    <div className="m-bars" aria-hidden="true">
      {values.map((v, i) => (
        <i
          key={i}
          className={i === on ? 'on' : undefined}
          style={{ height: `${Math.max(6, (v / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

export const STATUS_COLOR: Record<StatStatus, string> = {
  CONFIRMED: 'var(--m-brand)',
  DONE: 'var(--m-teal)',
  SCHEDULED: 'var(--m-amber-d)',
  CANCELLED: 'var(--m-red-d)',
  NO_SHOW: 'var(--m-slate)',
};

export function Donut({
  parts,
  total,
  label,
}: {
  parts: { name: string; value: number; color: string }[];
  total: number;
  label: string;
}) {
  const r = 70;
  const c = 2 * Math.PI * r;
  const visible = parts.filter((p) => p.value > 0);
  const starts = visible.map((_, i) =>
    visible.slice(0, i).reduce((n, p) => n + (p.value / total) * c, 0),
  );
  const description = parts.map((p) => `${p.name} ${p.value}`).join(', ');
  return (
    <svg
      viewBox="0 0 190 190"
      role="img"
      aria-label={`${label}: ${description}`}
      className="m-donut"
    >
      {total === 0 && (
        <circle r={r} cx={95} cy={95} fill="none" stroke="var(--m-line)" strokeWidth={26} />
      )}
      {visible.map((p, i) => {
        const len = (p.value / total) * c;
        const gap = visible.length > 1 ? 2 : 0;
        return (
          <circle
            key={p.name}
            r={r}
            cx={95}
            cy={95}
            fill="none"
            stroke={p.color}
            strokeWidth={26}
            strokeDasharray={`${Math.max(0, len - gap)} ${c - len + gap}`}
            strokeDashoffset={-(starts[i] ?? 0)}
            transform="rotate(-90 95 95)"
          />
        );
      })}
      <text x={95} y={98} textAnchor="middle" className="m-donut-n">
        {total}
      </text>
      <text x={95} y={118} textAnchor="middle" className="m-donut-l">
        agendamentos
      </text>
    </svg>
  );
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** Smooth line through the points without overshooting between them (no dips below the data). */
function smooth(pts: [number, number][]): string {
  const first = pts[0];
  if (!first) return '';
  let d = `M${first[0]},${first[1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p0 = pts[i - 1] ?? p1;
    const p3 = pts[i + 2] ?? p2;
    const lo = Math.min(p1[1], p2[1]);
    const hi = Math.max(p1[1], p2[1]);
    const clamp = (v: number) => Math.min(hi, Math.max(lo, v));
    const c1y = clamp(p1[1] + (p2[1] - p0[1]) / 6);
    const c2y = clamp(p2[1] - (p3[1] - p1[1]) / 6);
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${c1y} ${p2[0] - (p3[0] - p1[0]) / 6},${c2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/** Two-series area chart (appointments and confirmed) over the given days. */
export function AreaChart({ days }: { days: DayPoint[] }) {
  const W = 860;
  const H = 230;
  const L = 40;
  const B = 28;
  const T = 10;
  const R = 12;
  const peak = Math.max(1, ...days.map((d) => d.total));
  const step = peak <= 5 ? 1 : peak <= 10 ? 2 : peak <= 20 ? 5 : 10;
  const max = Math.ceil(peak / step) * step;
  const n = days.length;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, n - 1);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const total = days.map((d, i) => [x(i), y(d.total)] as [number, number]);
  const conf = days.map((d, i) => [x(i), y(d.confirmed)] as [number, number]);
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const labelAt = [0, 5, 10, 15, 20, 25, n - 1].filter((v, i, a) => v < n && a.indexOf(v) === i);
  const fill = (p: [number, number][]) => `${smooth(p)} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const lastT = total[n - 1];
  const lastC = conf[n - 1];
  const sum = days.reduce((s, d) => s + d.total, 0);
  return (
    <div
      className="m-area-wrap"
      tabIndex={0}
      role="region"
      aria-label="Gráfico de agendamentos por dia"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label={`Agendamentos por dia nos últimos ${n} dias: ${sum} no total`}
        className="m-area"
      >
        <defs>
          <linearGradient id="m-ga" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--m-brand)" stopOpacity=".35" />
            <stop offset="1" stopColor="var(--m-brand)" stopOpacity=".02" />
          </linearGradient>
          <linearGradient id="m-gb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--m-teal)" stopOpacity=".35" />
            <stop offset="1" stopColor="var(--m-teal)" stopOpacity=".02" />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--m-line)" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" className="m-axis">
              {v}
            </text>
          </g>
        ))}
        {labelAt.map((i) => {
          const [yy, mm, dd] = days[i]!.key.split('-').map(Number) as [number, number, number];
          void yy;
          return (
            <text
              key={i}
              x={x(i)}
              y={H - 8}
              textAnchor={i === n - 1 ? 'end' : 'middle'}
              className="m-axis"
            >
              {dd} {MONTHS[mm - 1]}
            </text>
          );
        })}
        <path d={fill(total)} fill="url(#m-ga)" stroke="none" />
        <path d={smooth(total)} fill="none" stroke="var(--m-brand)" strokeWidth={2} />
        <path d={fill(conf)} fill="url(#m-gb)" stroke="none" />
        <path d={smooth(conf)} fill="none" stroke="var(--m-teal)" strokeWidth={2} />
        {lastT && <circle cx={lastT[0]} cy={lastT[1]} r={4} fill="var(--m-brand)" />}
        {lastC && <circle cx={lastC[0]} cy={lastC[1]} r={4} fill="var(--m-teal)" />}
      </svg>
    </div>
  );
}
