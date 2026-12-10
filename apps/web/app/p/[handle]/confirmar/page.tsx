import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DateTime } from 'luxon';
import { bookAppointment } from '@/app/actions/public';
import { Icon } from '@/components/icons';
import { MaskedInput } from '@/components/masked-input';
import { ProCard, PubShell, StepHead } from '@/components/pub';
import { prisma } from '@/lib/db';
import { getPublicProfessional } from '@/lib/public';

type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ servico?: string; inicio?: string; erro?: string }>;
};

const ERRORS: Record<string, string> = {
  dados: 'Confira seu nome, telefone (com DDD) e e-mail.',
  muitas: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
};
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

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

  const when = start.setLocale('pt-BR').toFormat("ccc, dd 'de' LLL, HH:mm");

  return (
    <PubShell>
      <ProCard
        name={pro.name}
        title="Confirmar agendamento"
        subtitle="Falta pouco para reservar."
      />
      <form action={bookAppointment} className="pb-grid2">
        <input type="hidden" name="handle" value={pro.handle} />
        <input type="hidden" name="serviceId" value={service.id} />
        <input type="hidden" name="startsAt" value={start.toUTC().toISO() ?? ''} />

        <section className="pb-card">
          <Link className="pb-back" href={`/p/${pro.handle}?servico=${service.id}`}>
            <Icon name="left" />
            Trocar horário
          </Link>
          <StepHead n={4}>Seus dados</StepHead>
          {erro && (
            <p className="pb-alert" role="alert" style={{ marginBottom: 14 }}>
              {ERRORS[erro] ?? 'Algo deu errado.'}
            </p>
          )}
          <div className="pb-form">
            <div className="pb-fld">
              <input
                id="name"
                name="name"
                placeholder=" "
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
              />
              <label htmlFor="name">Seu nome</label>
            </div>
            <div className="pb-fld">
              <MaskedInput kind="phone" id="phone" name="phone" required placeholder=" " />
              <label htmlFor="phone">WhatsApp (com DDD)</label>
            </div>
            <div className="pb-fld">
              <input
                id="email"
                name="email"
                type="email"
                placeholder=" "
                autoComplete="email"
                inputMode="email"
                maxLength={254}
              />
              <label htmlFor="email">E-mail (opcional)</label>
            </div>
            <p className="pb-hint">
              Se informar o e-mail, enviamos a confirmação com o link para cancelar ou remarcar.
            </p>
            <label className="pb-chk">
              <input type="checkbox" name="consent" />
              <span>
                Aceito receber lembretes deste horário por WhatsApp ou e-mail. Uso só nome, data e
                hora.
              </span>
            </label>
            <p className="pb-hint">
              Usamos só seu nome, telefone e e-mail (se informado) para este agendamento. Não
              escreva informações de saúde. Veja a{' '}
              <a href="/privacidade">política de privacidade</a>.
            </p>
          </div>
        </section>

        <section className="pb-card">
          <h2 className="pb-h2">Seu horário</h2>
          <div className="pb-sum first">
            <dl>
              <div>
                <dt>Com</dt>
                <dd>{pro.name}</dd>
              </div>
              <div>
                <dt>Serviço</dt>
                <dd>{service.name}</dd>
              </div>
              <div>
                <dt>Duração</dt>
                <dd>{service.durationMin} minutos</dd>
              </div>
              <div>
                <dt>Quando</dt>
                <dd>{when}</dd>
              </div>
              {service.priceCents != null && (
                <div className="tot">
                  <dt>Valor</dt>
                  <dd>{brl.format(service.priceCents / 100)}</dd>
                </div>
              )}
            </dl>
          </div>
          <button type="submit" className="pb-cta">
            Confirmar agendamento
          </button>
        </section>
      </form>
    </PubShell>
  );
}
