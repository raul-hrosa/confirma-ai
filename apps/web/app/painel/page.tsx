import Link from 'next/link';
import { DateTime } from 'luxon';
import { AreaChart, Donut, MiniBars, STATUS_COLOR } from '@/components/charts';
import { CopyButton } from '@/components/copy-button';
import { Icon } from '@/components/icons';
import { requireProfessional } from '@/lib/auth-guard';
import { prisma } from '@/lib/db';
import { buildStats, statsRange } from '@/lib/stats';

const pct = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export default async function Resumo() {
  const pro = await requireProfessional();
  const now = new Date();
  const range = statsRange(now, pro.timezone);
  const rows = await prisma.appointment.findMany({
    where: { professionalId: pro.id, startsAt: { gte: range.from, lt: range.to } },
    select: { startsAt: true, status: true, service: { select: { name: true } } },
  });
  const s = buildStats(
    rows.map((r) => ({ startsAt: r.startsAt, status: r.status, serviceName: r.service.name })),
    now,
    pro.timezone,
  );
  const first = DateTime.fromISO(s.perDay[0]!.key, { zone: pro.timezone }).setLocale('pt-BR');
  const last = DateTime.fromISO(s.perDay[s.perDay.length - 1]!.key, {
    zone: pro.timezone,
  }).setLocale('pt-BR');
  const periodo = `${first.toFormat("dd 'de' LLLL")} a ${last.toFormat("dd 'de' LLLL")}`;
  const noShows = s.byStatus.NO_SHOW;
  const tail = s.perDay.slice(-12).map((d) => d.total);
  const parts = [
    { name: 'Confirmado', value: s.byStatus.CONFIRMED, color: STATUS_COLOR.CONFIRMED },
    { name: 'Realizado', value: s.byStatus.DONE, color: STATUS_COLOR.DONE },
    { name: 'Aguardando', value: s.byStatus.SCHEDULED, color: STATUS_COLOR.SCHEDULED },
    { name: 'Cancelado', value: s.byStatus.CANCELLED, color: STATUS_COLOR.CANCELLED },
    { name: 'Faltou', value: s.byStatus.NO_SHOW, color: STATUS_COLOR.NO_SHOW },
  ];
  const totalAll = parts.reduce((n, p) => n + p.value, 0);
  const delta = s.week.deltaPct;

  return (
    <main className="m-main">
      <div className="m-pt">
        <div>
          <h1>Resumo</h1>
          <p>Últimos 30 dias, de {periodo}</p>
        </div>
      </div>

      <div className="m-grid">
        <div className="c4">
          <section className="m-card m-kpi" aria-label="Comparecimento">
            <div className="l">Comparecimento</div>
            <div className="v">
              {s.attendanceRate === null ? '-' : `${s.attendanceRate}%`}
              <span className="d flat">
                {s.byStatus.DONE} realizado(s), {noShows} falta(s)
              </span>
            </div>
            <MiniBars values={tail} on={tail.length - 1} />
          </section>
        </div>
        <div className="c4">
          <section className="m-card m-kpi" aria-label="Agendamentos na semana">
            <div className="l">Agendamentos na semana</div>
            <div className="v">
              {s.week.current}
              {delta !== null && (
                <span className={`d ${delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}`}>
                  {delta > 0 ? '+' : ''}
                  {delta}% sobre a anterior
                </span>
              )}
            </div>
            <MiniBars values={s.ahead} on={0} />
          </section>
        </div>
        <div className="c4">
          <section className="m-card m-kpi" aria-label="Aguardando confirmação">
            <div className="l">Aguardando confirmação</div>
            <div className="v">
              {s.awaiting}
              <span className="d flat">{s.awaiting ? 'Envie um lembrete' : 'Tudo em dia'}</span>
            </div>
            <MiniBars values={s.ahead} on={0} />
          </section>
        </div>

        <div className="c5">
          <section className="m-card" aria-label="Situação dos agendamentos">
            <div className="m-ch">
              <div>
                <h2>Situação dos agendamentos</h2>
                <p>Todos os do período</p>
              </div>
            </div>
            <Donut parts={parts} total={totalAll} label="Agendamentos por situação" />
            <ul className="m-legend">
              {parts.map((p) => (
                <li key={p.name}>
                  <i style={{ background: p.color }} />
                  {p.name}
                  <b>{p.value}</b>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="c7 m-stack">
          <section className="m-card" aria-label="Serviços mais agendados">
            <div className="m-ch">
              <div>
                <h2>Serviços mais agendados</h2>
                <p>Sem contar os cancelados</p>
              </div>
            </div>
            {s.topServices.length === 0 ? (
              <div className="m-blank">
                <Icon name="list" />
                <b>Nada no período</b>
                <span>Os serviços mais pedidos aparecem aqui.</span>
              </div>
            ) : (
              <div className="m-tw">
                <table className="m-tbl">
                  <thead>
                    <tr>
                      <th>Serviço</th>
                      <th className="r">Agend.</th>
                      <th className="r">Parcela</th>
                      <th className="r">Faltas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.topServices.map((t) => (
                      <tr key={t.name}>
                        <td data-label="Serviço">{t.name}</td>
                        <td className="r" data-label="Agendamentos">
                          {t.count}
                        </td>
                        <td className="r" data-label="Parcela">
                          {pct.format(t.share)}%
                        </td>
                        <td className="r" data-label="Faltas">
                          {pct.format(t.noShowRate)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="m-card tint" aria-label="Seu link de agendamento">
            <div className="m-ch">
              <div>
                <h2>Seu link de agendamento</h2>
                <p>Coloque na bio do Instagram e no WhatsApp</p>
              </div>
            </div>
            <div className="m-link-stat">
              <b>/p/{pro.handle}</b>
              <span className="m-sp" />
              <Link className="m-btn out" href={`/p/${pro.handle}`} target="_blank">
                <Icon name="link" />
                Abrir
              </Link>
              <CopyButton path={`/p/${pro.handle}`} />
            </div>
          </section>
        </div>

        <div className="c12">
          <section className="m-card" aria-label="Agendamentos por dia">
            <div className="m-ch">
              <div>
                <h2>Agendamentos por dia</h2>
                <p>Sem contar os cancelados</p>
              </div>
            </div>
            <div className="m-tiles">
              <div className="m-tile b">
                <b>{s.active}</b>Agendamentos
              </div>
              <div className="m-tile t">
                <b>{s.confirmed}</b>Confirmados ou realizados
              </div>
              <div className="m-tile">
                <b>{s.attendanceRate === null ? '-' : `${s.attendanceRate}%`}</b>Compareceram
              </div>
              <div className="m-tile">
                <b>{noShows}</b>Faltas
              </div>
            </div>
            <AreaChart days={s.perDay} />
            <div className="m-keys">
              <span>
                <i style={{ background: 'var(--m-brand)' }} />
                Agendamentos
              </span>
              <span>
                <i style={{ background: 'var(--m-teal)' }} />
                Confirmados ou realizados
              </span>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
