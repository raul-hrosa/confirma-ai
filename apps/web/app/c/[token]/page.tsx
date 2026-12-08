import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DateTime } from 'luxon';
import { cancelAppointment, confirmAppointment } from '@/app/actions/cliente';
import { describeLink, findByToken } from '@/lib/appointment-link';

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ ok?: string; erro?: string; cancelar?: string }>;
};

const OK: Record<string, string> = {
  confirmado: 'Presença confirmada. Até lá!',
  cancelado: 'Agendamento cancelado.',
  remarcado: 'Horário remarcado. Confirme sua presença abaixo.',
};
const ERR: Record<string, string> = {
  prazo: 'O prazo para alterar este horário já passou. Fale diretamente com o profissional.',
  encerrado: 'Este agendamento não pode mais ser alterado.',
  muitas: 'Muitas tentativas. Aguarde alguns minutos.',
};
const CLOSED: Record<string, string> = {
  CANCELLED: 'Este agendamento foi cancelado.',
  DONE: 'Este atendimento já foi realizado.',
  NO_SHOW: 'Este atendimento foi encerrado.',
};

export default async function LinkDoCliente({ params, searchParams }: Props) {
  const { token } = await params;
  const { ok, erro, cancelar } = await searchParams;
  const a = await findByToken(token);
  if (!a) notFound();

  const { state, canChange } = describeLink(a);
  const pro = a.professional;
  const start = DateTime.fromJSDate(a.startsAt, { zone: pro.timezone }).setLocale('pt-BR');
  const when = start.toFormat("cccc, dd/MM 'às' HH:mm");
  const hours = Math.round((pro.minCancelNoticeMin / 60) * 10) / 10;

  return (
    <main>
      <h1>Seu agendamento</h1>
      {ok && OK[ok] && (
        <p className="ok" role="status">
          {OK[ok]}
        </p>
      )}
      {erro && (
        <p className="error" role="alert">
          {ERR[erro] ?? 'Algo deu errado.'}
        </p>
      )}
      <p>
        <strong>{a.service.name}</strong> com {pro.name}
        <br />
        {when} <span className="hint">(horário de {start.toFormat('ZZZZ')})</span>
        <br />
        <span className="hint">Olá, {a.client.name}.</span>
      </p>

      {state === 'closed' && <p>{CLOSED[a.status] ?? 'Este agendamento foi encerrado.'}</p>}
      {state === 'expired' && <p>Este link não está mais ativo, pois o horário já começou.</p>}

      {state === 'open' && (
        <>
          <p>
            Status:{' '}
            <strong>{a.status === 'CONFIRMED' ? 'Confirmado' : 'Aguardando confirmação'}</strong>
          </p>
          {a.status === 'SCHEDULED' && (
            <form action={confirmAppointment}>
              <input type="hidden" name="token" value={token} />
              <button type="submit">Confirmar presença</button>
            </form>
          )}

          <h2>Precisa mudar?</h2>
          <p className="hint">
            Política: é possível cancelar ou remarcar até {hours} h antes do horário.
          </p>
          {!canChange ? (
            <p>O prazo para alterar já passou. Fale diretamente com {pro.name}.</p>
          ) : cancelar ? (
            <form action={cancelAppointment}>
              <input type="hidden" name="token" value={token} />
              <p role="alert">Tem certeza que deseja cancelar este agendamento?</p>
              <button type="submit">Sim, cancelar</button>
              <p>
                <Link href={`/c/${token}`}>Voltar</Link>
              </p>
            </form>
          ) : (
            <p className="chips">
              <Link className="chip" href={`/c/${token}/remarcar`}>
                Remarcar
              </Link>
              <Link className="chip" href={`/c/${token}?cancelar=1`}>
                Cancelar
              </Link>
            </p>
          )}
        </>
      )}
    </main>
  );
}
