import { notFound } from 'next/navigation';
import { DateTime } from 'luxon';
import { Icon } from '@/components/icons';
import { Shell } from '@/components/shell';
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
    <Shell title="Horário reservado" proName={pro.name}>
      <div className="done" role="status">
        <div className="check-big">
          <Icon name="check" />
        </div>
        <h1 style={{ margin: 0 }}>Agendado!</h1>
      </div>
      <div className="card det" style={{ marginTop: '1rem' }}>
        <div>
          <Icon name="calendar" />
          <span>
            <b>{when}</b>
            <span>{appointment.service.name}</span>
          </span>
        </div>
        <div>
          <Icon name="user" />
          <span>
            <b>{pro.name}</b>
          </span>
        </div>
      </div>
      <div className="note">
        <Icon name="link" />
        <span>Guarde este link: é por ele que você confirma, cancela ou remarca o horário.</span>
      </div>
      <a className="btn" href={`/c/${t}`}>
        <Icon name="link" />
        Gerenciar meu agendamento
      </a>
    </Shell>
  );
}
