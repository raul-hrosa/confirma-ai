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
    <main className="m-main">
      <div className="m-pt">
        <div>
          <h1>Ajustes</h1>
          <p>Seu perfil, fuso horário e regras de cancelamento.</p>
        </div>
      </div>
      {ok && (
        <p className="m-msg ok" role="status">
          Configurações salvas.
        </p>
      )}
      {erro === 'demo' && (
        <p className="m-msg error" role="alert">
          A conta de demonstração não pode ser excluída.
        </p>
      )}
      {erro === 'dados' && (
        <p className="m-msg error" role="alert">
          Confira os dados informados.
        </p>
      )}

      <section className="m-card">
        <div className="m-ch">
          <b>Perfil e regras</b>
          <span>Aparece para os clientes</span>
        </div>
        <form action={updateSettings} className="m-fh f-set">
          <div className="m-wide">
            <label htmlFor="name">Seu nome</label>
            <input id="name" name="name" defaultValue={pro.name} required maxLength={80} />
          </div>
          <div className="m-wide">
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
            <div className="m-suffix">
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
            <div className="m-suffix">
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
            <div className="m-suffix">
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
          <div className="m-wide m-info">
            <Icon name="info" />
            <span>
              A política de cancelamento é mostrada ao cliente. Dentro do prazo, ele não consegue
              alterar sozinho e precisa falar com você.
            </span>
          </div>
          <button type="submit" className="m-btn">
            <Icon name="check" />
            Salvar
          </button>
        </form>
      </section>

      <section className="m-card danger">
        <div className="m-ch">
          <b>Excluir minha conta</b>
          <span>Ação definitiva</span>
        </div>
        <form action={deleteAccount} className="m-fh">
          {erro === 'confirmacao' && (
            <p className="m-msg error m-wide" role="alert">
              Digite exatamente o seu apelido para confirmar.
            </p>
          )}
          <p className="m-hint m-wide">
            Apaga definitivamente sua conta, serviços, horários, clientes e atendimentos. Para
            confirmar, digite seu apelido: <strong>{pro.handle}</strong>
          </p>
          <div>
            <label htmlFor="confirm">Apelido</label>
            <input id="confirm" name="confirm" autoComplete="off" required />
          </div>
          <button type="submit" className="m-btn bad">
            Excluir conta e dados
          </button>
        </form>
      </section>
    </main>
  );
}
