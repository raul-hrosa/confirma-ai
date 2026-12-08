import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DateTime } from 'luxon';
import { cancelAppointment, confirmAppointment } from '@/app/actions/cliente';
import { Icon } from '@/components/icons';
import { Shell } from '@/components/shell';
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
  const hours = Math.round((pro.minCancelNoticeMin / 60) * 10) / 10;

  const badge =
    state === 'open' ? (
      <span className={`badge ${a.status}`}>
        {a.status === 'CONFIRMED' ? 'Confirmado' : 'Aguardando confirmação'}
      </span>
    ) : null;

  return (
    <Shell
      title={`Olá, ${a.client.name.split(' ')[0]}`}
      subtitle={`Este é o seu horário com ${pro.name}.`}
      proName={pro.name}
      badge={badge}
    >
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
      <div className="card sum">
        <div className="leaf">
          <small>{start.toFormat('LLL')}</small>
          <b>{start.toFormat('dd')}</b>
        </div>
        <div>
          <b className="t">{start.toFormat("cccc, dd/MM 'às' HH:mm")}</b>
          <span>
            {a.service.name} com {pro.name}
          </span>
          <br />
          <span>(horário de {start.toFormat('ZZZZ')})</span>
        </div>
      </div>

      {state === 'closed' && (
        <div className="note bad">
          <Icon name="info" />
          <span>{CLOSED[a.status] ?? 'Este agendamento foi encerrado.'}</span>
        </div>
      )}
      {state === 'expired' && (
        <div className="note bad">
          <Icon name="info" />
          <span>Este link não está mais ativo, pois o horário já começou.</span>
        </div>
      )}

      {state === 'open' && (
        <>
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
            <div className="note">
              <Icon name="info" />
              <span>O prazo para alterar já passou. Fale diretamente com {pro.name}.</span>
            </div>
          ) : cancelar ? (
            <form action={cancelAppointment} className="card pad">
              <input type="hidden" name="token" value={token} />
              <p role="alert" style={{ margin: 0, fontWeight: 700 }}>
                Tem certeza que deseja cancelar este agendamento?
              </p>
              <button type="submit" style={{ background: 'var(--bad)' }}>
                Sim, cancelar
              </button>
              <Link className="btn out" href={`/c/${token}`}>
                Voltar
              </Link>
            </form>
          ) : (
            <div className="rows">
              <Link href={`/c/${token}/remarcar`}>
                <span className="ic">
                  <Icon name="swap" />
                </span>
                Remarcar
                <Icon name="right" />
              </Link>
              <Link className="bad" href={`/c/${token}?cancelar=1`}>
                <span className="ic">
                  <Icon name="x" />
                </span>
                Cancelar
                <Icon name="right" />
              </Link>
            </div>
          )}
        </>
      )}
    </Shell>
  );
}
