import { deleteAccount, updateSettings } from '@/app/actions/painel';
import { Icon } from '@/components/icons';
import { requireProfessional } from '@/lib/auth-guard';

const ZONES = [
  ['America/Sao_Paulo', 'Brasília (São Paulo, Rio, Belo Horizonte)'],
  ['America/Manaus', 'Amazonas (Manaus)'],
  ['America/Cuiaba', 'Mato Grosso (Cuiabá)'],
  ['America/Campo_Grande', 'Mato Grosso do Sul'],
  ['America/Belem', 'Pará, Amapá (Belém)'],
  ['America/Fortaleza', 'Nordeste (Fortaleza, Recife, Salvador)'],
  ['America/Rio_Branco', 'Acre (Rio Branco)'],
  ['America/Noronha', 'Fernando de Noronha'],
] as const;

export default async function Configuracoes({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const pro = await requireProfessional();
  const { ok, erro } = await searchParams;
  const zones: readonly (readonly [string, string])[] = ZONES.some(([z]) => z === pro.timezone)
    ? ZONES
    : [[pro.timezone, pro.timezone], ...ZONES];

  return (
    <main className="wide">
      <div className="page-title">
        <div>
          <h1>Ajustes</h1>
          <p className="hint">Seu perfil, fuso horário e regras de cancelamento.</p>
        </div>
      </div>
      {ok && (
        <p className="ok" role="status">
          Configurações salvas.
        </p>
      )}
      {erro === 'dados' && (
        <p className="error" role="alert">
          Confira os dados informados.
        </p>
      )}

      <section className="panel">
        <div className="ph">
          <b>Perfil e regras</b>
          <span>Aparece para os clientes</span>
        </div>
        <form action={updateSettings} className="fh f-set">
          <div className="f-wide">
            <label htmlFor="name">Seu nome</label>
            <input id="name" name="name" defaultValue={pro.name} required maxLength={80} />
          </div>
          <div className="f-wide">
            <label htmlFor="timezone">Fuso horário</label>
            <select id="timezone" name="timezone" defaultValue={pro.timezone}>
              {zones.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cancelNoticeHours">Cancelar ou remarcar até</label>
            <div className="in-suffix">
              <input
                id="cancelNoticeHours"
                name="cancelNoticeHours"
                type="number"
                min={0}
                max={168}
                defaultValue={Math.round(pro.minCancelNoticeMin / 60)}
                required
              />
              <span>h antes</span>
            </div>
          </div>
          <div>
            <label htmlFor="bookingNoticeHours">Antecedência para agendar</label>
            <div className="in-suffix">
              <input
                id="bookingNoticeHours"
                name="bookingNoticeHours"
                type="number"
                min={0}
                max={168}
                defaultValue={Math.round(pro.minBookingNoticeMin / 60)}
                required
              />
              <span>h</span>
            </div>
          </div>
          <div>
            <label htmlFor="maxHorizonDays">Aceitar agendamentos até</label>
            <div className="in-suffix">
              <input
                id="maxHorizonDays"
                name="maxHorizonDays"
                type="number"
                min={1}
                max={365}
                defaultValue={pro.maxHorizonDays}
                required
              />
              <span>dias</span>
            </div>
          </div>
          <div className="f-wide note" style={{ margin: '1rem 0 0' }}>
            <Icon name="info" />
            <span>
              A política de cancelamento é mostrada ao cliente. Dentro do prazo, ele não consegue
              alterar sozinho e precisa falar com você.
            </span>
          </div>
          <button type="submit">
            <Icon name="check" />
            Salvar
          </button>
        </form>
      </section>

      <section className="panel danger">
        <div className="ph">
          <b>Excluir minha conta</b>
          <span>Ação definitiva</span>
        </div>
        <form action={deleteAccount} className="fh f-del">
          {erro === 'confirmacao' && (
            <p className="error f-wide" role="alert">
              Digite exatamente o seu apelido para confirmar.
            </p>
          )}
          <p className="hint f-wide" style={{ margin: 0 }}>
            Apaga definitivamente sua conta, serviços, horários, clientes e atendimentos. Para
            confirmar, digite seu apelido: <strong>{pro.handle}</strong>
          </p>
          <div>
            <label htmlFor="confirm">Apelido</label>
            <input id="confirm" name="confirm" autoComplete="off" required />
          </div>
          <button type="submit" className="bad">
            Excluir conta e dados
          </button>
        </form>
      </section>
    </main>
  );
}
