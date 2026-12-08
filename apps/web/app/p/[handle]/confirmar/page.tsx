import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DateTime } from 'luxon';
import { bookAppointment } from '@/app/actions/public';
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
    <main>
      <h1>Confirmar agendamento</h1>
      <p>
        <strong>{service.name}</strong> com {pro.name}
        <br />
        {when}
      </p>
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
      <p>
        <Link href={`/p/${pro.handle}?servico=${service.id}`}>Escolher outro horário</Link>
      </p>
    </main>
  );
}
