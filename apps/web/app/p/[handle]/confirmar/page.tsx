import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DateTime } from 'luxon';
import { bookAppointment } from '@/app/actions/public';
import { Icon } from '@/components/icons';
import { Shell } from '@/components/shell';
import { prisma } from '@/lib/db';
import { getPublicProfessional } from '@/lib/public';

type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ servico?: string; inicio?: string; erro?: string }>;
};

const ERRORS: Record<string, string> = {
  dados: 'Confira seu nome e telefone (com DDD).',
  muitas: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
};

export default async function Confirmar({ params, searchParams }: Props) {
  const { handle } = await params;
  const { servico, inicio, erro } = await searchParams;
  const pro = await getPublicProfessional(handle);
  const service = servico
    ? await prisma.service.findFirst({
        where: { id: servico, professionalId: pro.id, active: true },
      })
    : null;
  const start = inicio ? DateTime.fromISO(inicio, { zone: pro.timezone }) : null;
  if (!service || !start?.isValid) notFound();

  const when = start.setLocale('pt-BR').toFormat("cccc, dd/MM 'às' HH:mm");

  return (
    <Shell title="Confirmar agendamento" subtitle="Falta pouco para reservar." proName={pro.name}>
      <div className="card sum">
        <div className="leaf">
          <small>{start.setLocale('pt-BR').toFormat('LLL')}</small>
          <b>{start.toFormat('dd')}</b>
        </div>
        <div>
          <b className="t">{service.name}</b>
          <span>{when}</span>
          <br />
          <span>com {pro.name}</span>
        </div>
      </div>
      <form action={bookAppointment}>
        {erro && (
          <p className="error" role="alert">
            {ERRORS[erro] ?? 'Algo deu errado.'}
          </p>
        )}
        <input type="hidden" name="handle" value={pro.handle} />
        <input type="hidden" name="serviceId" value={service.id} />
        <input type="hidden" name="startsAt" value={start.toUTC().toISO() ?? ''} />
        <label htmlFor="name">Seu nome</label>
        <input id="name" name="name" autoComplete="name" required minLength={2} maxLength={80} />
        <label htmlFor="phone">Seu WhatsApp (com DDD)</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          required
          placeholder="(11) 91234-5678"
        />
        <label className="check">
          <input type="checkbox" name="consent" /> Aceito receber lembretes deste horário por
          WhatsApp.
        </label>
        <p className="hint">
          Usamos só seu nome e telefone para este agendamento. Não escreva informações de saúde.
          Veja a <a href="/privacidade">política de privacidade</a>.
        </p>
        <button type="submit">Confirmar agendamento</button>
      </form>
      <Link className="btn out" href={`/p/${pro.handle}?servico=${service.id}`}>
        <Icon name="left" />
        Escolher outro horário
      </Link>
    </Shell>
  );
}
