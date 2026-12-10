import { notFound } from 'next/navigation';
import { DateTime } from 'luxon';
import { Icon } from '@/components/icons';
import { PubShell } from '@/components/pub';
import { prisma } from '@/lib/db';
import { getPublicProfessional } from '@/lib/public';
import { hashToken } from '@/lib/tokens';

type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ t?: string }>;
};

export default async function Agendado({ params, searchParams }: Props) {
  const { handle } = await params;
  const { t } = await searchParams;
  const pro = await getPublicProfessional(handle);
  const appointment = t
    ? await prisma.appointment.findFirst({
        where: { tokenHash: hashToken(t), professionalId: pro.id },
        include: { service: true },
      })
    : null;
  if (!appointment) notFound();

  const when = DateTime.fromJSDate(appointment.startsAt, { zone: pro.timezone })
    .setLocale('pt-BR')
    .toFormat("cccc, dd/MM 'às' HH:mm");

  return (
    <PubShell narrow>
      <section className="pb-card pb-done" role="status">
        <div className="okc">
          <Icon name="check" />
        </div>
        <h1>Horário reservado</h1>
        <div className="pb-when">
          <b>{when}</b>
          <span>
            {appointment.service.name}, {appointment.service.durationMin} minutos
            <br />
            com {pro.name}
          </span>
        </div>
        <div className="pb-note" style={{ justifyContent: 'center', textAlign: 'left' }}>
          <Icon name="link" />
          <span>Guarde este link: é por ele que você confirma, cancela ou remarca o horário.</span>
        </div>
        <a className="pb-cta" href={`/c/${t}`}>
          <Icon name="link" />
          Gerenciar meu agendamento
        </a>
      </section>
    </PubShell>
  );
}
