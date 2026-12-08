import Link from 'next/link';
import { DateTime } from 'luxon';
import { Icon, type IconName } from '@/components/icons';
import { Shell } from '@/components/shell';
import { DayStrip, TimeGroups } from '@/components/slots';
import { listFreeSlotsByDay } from '@/lib/booking';
import { prisma } from '@/lib/db';
import { getPublicProfessional } from '@/lib/public';

type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ servico?: string; dia?: string; erro?: string }>;
};

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const ICONS: IconName[] = ['zap', 'calendar', 'user'];

export default async function PaginaPublica({ params, searchParams }: Props) {
  const { handle } = await params;
  const { servico, dia, erro } = await searchParams;
  const pro = await getPublicProfessional(handle);
  const base = `/p/${pro.handle}`;

  const services = await prisma.service.findMany({
    where: { professionalId: pro.id, active: true },
    orderBy: { name: 'asc' },
  });
  const service = services.find((s) => s.id === servico);

  const byDay = service ? await listFreeSlotsByDay(pro, service.durationMin) : null;
  const days = byDay ? [...byDay.keys()] : [];
  const selectedDay = dia && byDay?.has(dia) ? dia : undefined;
  const times = selectedDay ? (byDay?.get(selectedDay) ?? []) : [];

  return (
    <Shell proName={pro.name} subtitle="Agende o seu horário em poucos toques.">
      {erro === 'ocupado' && (
        <p className="error" role="alert">
          Esse horário acabou de ser reservado por outra pessoa. Escolha outro abaixo.
        </p>
      )}

      <h2>O que você quer agendar?</h2>
      <p className="hint">Escolha o serviço. Você confirma o horário em seguida.</p>
      {services.length === 0 ? (
        <p className="empty">Este profissional ainda não configurou os serviços.</p>
      ) : (
        services.map((s, i) => (
          <Link
            key={s.id}
            className="svc"
            href={`${base}?servico=${s.id}`}
            aria-current={s.id === service?.id ? 'true' : undefined}
          >
            <span className="ic">
              <Icon name={ICONS[i % ICONS.length] ?? 'zap'} />
            </span>
            <span>
              <b>{s.name}</b>
              <span className="m">{s.durationMin} minutos</span>
            </span>
            <span className="pr">
              {s.priceCents != null ? brl.format(s.priceCents / 100) : ''}
              <Icon name="right" />
            </span>
          </Link>
        ))
      )}

      {service && (
        <>
          <h2>Quando fica bom para você?</h2>
          {days.length === 0 ? (
            <p className="empty">Não há horários livres nos próximos dias.</p>
          ) : (
            <DayStrip
              days={days}
              selected={selectedDay}
              zone={pro.timezone}
              href={(d) => `${base}?servico=${service.id}&dia=${d}`}
            />
          )}
        </>
      )}

      {service && selectedDay && (
        <>
          <h2 style={{ fontSize: '1.05rem' }}>
            {DateTime.fromISO(selectedDay, { zone: pro.timezone })
              .setLocale('pt-BR')
              .toFormat("cccc, dd 'de' LLLL")}
          </h2>
          <TimeGroups
            times={times}
            zone={pro.timezone}
            render={(t, label) => (
              <Link
                key={t.toISOString()}
                className="tm"
                href={`${base}/confirmar?servico=${service.id}&inicio=${encodeURIComponent(t.toISOString())}`}
              >
                {label}
              </Link>
            )}
          />
        </>
      )}

      {!service && (
        <div className="note">
          <Icon name="shield" />
          <span>
            Você confirma, remarca ou cancela pelo link que receber. Sem cadastro e sem senha.
          </span>
        </div>
      )}
    </Shell>
  );
}
