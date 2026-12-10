import Link from 'next/link';
import { DateTime } from 'luxon';
import { Icon, type IconName } from '@/components/icons';
import { PubCalendar, PubShell, PubTimes, ProCard, StepHead, pickMonth } from '@/components/pub';
import { listFreeSlotsByDay } from '@/lib/booking';
import { monthOf } from '@/lib/calendar';
import { prisma } from '@/lib/db';
import { getPublicProfessional } from '@/lib/public';

type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ servico?: string; dia?: string; mes?: string; erro?: string }>;
};

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const ICONS: IconName[] = ['calendar', 'zap', 'user', 'chat'];

export default async function PaginaPublica({ params, searchParams }: Props) {
  const { handle } = await params;
  const { servico, dia, mes, erro } = await searchParams;
  const pro = await getPublicProfessional(handle);
  const base = `/p/${pro.handle}`;

  const services = await prisma.service.findMany({
    where: { professionalId: pro.id, active: true },
    orderBy: { name: 'asc' },
  });
  const service = services.find((s) => s.id === servico) ?? services[0];

  const byDay = service ? await listFreeSlotsByDay(pro, service.durationMin) : null;
  const days = byDay ? [...byDay.keys()] : [];
  const chosen = dia && byDay?.has(dia) ? dia : undefined;
  const month = pickMonth(mes, days, chosen);
  const selectedDay = chosen ?? days.find((d) => monthOf(d) === month);
  const times = selectedDay ? (byDay?.get(selectedDay) ?? []) : [];
  const dayLabel = selectedDay
    ? DateTime.fromISO(selectedDay, { zone: pro.timezone })
        .setLocale('pt-BR')
        .toFormat("cccc, dd 'de' LLLL")
    : '';

  return (
    <PubShell>
      <ProCard name={pro.name} subtitle="Agende o seu horário em poucos toques." />

      {erro === 'ocupado' && (
        <p className="pb-alert" role="alert">
          Esse horário acabou de ser reservado por outra pessoa. Escolha outro abaixo.
        </p>
      )}

      {!service ? (
        <p className="pb-card pb-empty">Este profissional ainda não configurou os serviços.</p>
      ) : (
        <div className="pb-grid">
          <section className="pb-card" aria-label="Serviço">
            <StepHead n={1}>Serviço</StepHead>
            {services.map((s, i) => (
              <Link
                key={s.id}
                className="pb-svc"
                href={`${base}?servico=${s.id}`}
                aria-current={s.id === service.id ? 'true' : undefined}
              >
                <span className="ic">
                  <Icon name={ICONS[i % ICONS.length] ?? 'zap'} />
                </span>
                <span>
                  <b>{s.name}</b>
                  <small>{s.durationMin} minutos</small>
                </span>
                <span className="pr">
                  {s.priceCents != null ? brl.format(s.priceCents / 100) : ''}
                </span>
              </Link>
            ))}
          </section>

          <section className="pb-card" aria-label="Dia">
            <StepHead n={2}>Dia</StepHead>
            {days.length === 0 ? (
              <p className="pb-empty">Não há horários livres nos próximos dias.</p>
            ) : (
              <PubCalendar
                days={days}
                month={month}
                selected={selectedDay}
                zone={pro.timezone}
                dayHref={(d) => `${base}?servico=${service.id}&dia=${d}`}
                monthHref={(m) => `${base}?servico=${service.id}&mes=${m}`}
              />
            )}
          </section>

          <section className="pb-card" aria-label="Horário">
            <StepHead n={3}>Horário</StepHead>
            {selectedDay ? (
              <>
                <p className="pb-slots-h">{dayLabel}</p>
                <PubTimes
                  times={times}
                  zone={pro.timezone}
                  render={(t, label) => (
                    <Link
                      key={t.toISOString()}
                      className="pb-t"
                      href={`${base}/confirmar?servico=${service.id}&inicio=${encodeURIComponent(t.toISOString())}`}
                    >
                      {label}
                    </Link>
                  )}
                />
              </>
            ) : (
              <p className="pb-empty">Escolha um dia no calendário para ver os horários.</p>
            )}
            <div className="pb-sum">
              <dl>
                <div>
                  <dt>Serviço</dt>
                  <dd>{service.name}</dd>
                </div>
                <div>
                  <dt>Duração</dt>
                  <dd>{service.durationMin} minutos</dd>
                </div>
                {service.priceCents != null && (
                  <div className="tot">
                    <dt>Valor</dt>
                    <dd>{brl.format(service.priceCents / 100)}</dd>
                  </div>
                )}
              </dl>
            </div>
            <div className="pb-note">
              <Icon name="shield" />
              <span>
                Escolha um horário para continuar. Você confirma, remarca ou cancela pelo link que
                receber.
              </span>
            </div>
          </section>
        </div>
      )}
    </PubShell>
  );
}
