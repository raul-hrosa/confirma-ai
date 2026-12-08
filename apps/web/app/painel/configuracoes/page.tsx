import { deleteAccount, updateSettings } from '@/app/actions/painel';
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
    <main>
      <h1>Configurações</h1>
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
      <form action={updateSettings}>
        <label htmlFor="name">Seu nome (aparece para os clientes)</label>
        <input id="name" name="name" defaultValue={pro.name} required maxLength={80} />
        <label htmlFor="timezone">Fuso horário</label>
        <select id="timezone" name="timezone" defaultValue={pro.timezone}>
          {zones.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <label htmlFor="cancelNoticeHours">Antecedência para cancelar ou remarcar (horas)</label>
        <input
          id="cancelNoticeHours"
          name="cancelNoticeHours"
          type="number"
          min={0}
          max={168}
          defaultValue={Math.round(pro.minCancelNoticeMin / 60)}
          required
        />
        <label htmlFor="bookingNoticeHours">
          Antecedência mínima para novos agendamentos (horas)
        </label>
        <input
          id="bookingNoticeHours"
          name="bookingNoticeHours"
          type="number"
          min={0}
          max={168}
          defaultValue={Math.round(pro.minBookingNoticeMin / 60)}
          required
        />
        <label htmlFor="maxHorizonDays">Quantos dias à frente aceitar agendamentos</label>
        <input
          id="maxHorizonDays"
          name="maxHorizonDays"
          type="number"
          min={1}
          max={365}
          defaultValue={pro.maxHorizonDays}
          required
        />
        <p className="hint">
          Esta política é mostrada ao cliente antes de cancelar. Dentro do prazo, o cliente não
          consegue alterar sozinho e precisa falar com você.
        </p>
        <button type="submit">Salvar</button>
      </form>

      <h2>Excluir minha conta</h2>
      <form action={deleteAccount}>
        {erro === 'confirmacao' && (
          <p className="error" role="alert">
            Digite exatamente o seu apelido para confirmar.
          </p>
        )}
        <p className="hint">
          Apaga definitivamente sua conta, serviços, horários, clientes e atendimentos. Para
          confirmar, digite seu apelido: <strong>{pro.handle}</strong>
        </p>
        <label htmlFor="confirm">Apelido</label>
        <input id="confirm" name="confirm" autoComplete="off" required />
        <button type="submit">Excluir conta e todos os dados</button>
      </form>
    </main>
  );
}
