import { notFound } from 'next/navigation';
import { DateTime } from 'luxon';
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
    <main>
      <h1>Agendado!</h1>
      <p role="status">
        <strong>{appointment.service.name}</strong> com {pro.name}
        <br />
        {when}
      </p>
      <p>
        Guarde este link: é por ele que você confirma, cancela ou remarca o horário.
        <br />
        <a href={`/c/${t}`}>{`/c/${t}`}</a>
      </p>
    </main>
  );
}
