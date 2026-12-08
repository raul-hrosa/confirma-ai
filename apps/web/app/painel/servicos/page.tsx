import { createService, deleteService, toggleService } from '@/app/actions/painel';
import { requireProfessional } from '@/lib/auth-guard';
import { prisma } from '@/lib/db';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export default async function Servicos({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const pro = await requireProfessional();
  const { erro } = await searchParams;
  const services = await prisma.service.findMany({
    where: { professionalId: pro.id },
    orderBy: { name: 'asc' },
  });

  return (
    <main>
      <h1>Serviços</h1>
      {erro && (
        <p className="error" role="alert">
          {erro === 'em-uso'
            ? 'Este serviço já tem atendimentos. Desative-o em vez de excluir.'
            : 'Confira os dados. A duração deve ter de 5 a 480 minutos.'}
        </p>
      )}
      {services.length === 0 ? (
        <p>Você ainda não cadastrou nenhum serviço.</p>
      ) : (
        <ul className="list">
          {services.map((s) => (
            <li key={s.id}>
              <div>
                <strong>{s.name}</strong>
                {!s.active && <span className="hint"> (inativo)</span>}
                <div className="hint">
                  {s.durationMin} min
                  {s.priceCents != null && ` · ${brl.format(s.priceCents / 100)}`}
                </div>
              </div>
              <div className="actions">
                <form action={toggleService}>
                  <input type="hidden" name="id" value={s.id} />
                  <button type="submit" className="link">
                    {s.active ? 'Desativar' : 'Ativar'}
                  </button>
                </form>
                <form action={deleteService}>
                  <input type="hidden" name="id" value={s.id} />
                  <button type="submit" className="link">
                    Excluir
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2>Novo serviço</h2>
      <form action={createService}>
        <label htmlFor="name">Nome</label>
        <input id="name" name="name" required maxLength={80} />
        <label htmlFor="durationMin">Duração (minutos)</label>
        <input
          id="durationMin"
          name="durationMin"
          type="number"
          min={5}
          max={480}
          step={5}
          defaultValue={50}
          required
        />
        <label htmlFor="price">Preço em reais (opcional)</label>
        <input id="price" name="price" inputMode="decimal" placeholder="80,00" />
        <button type="submit">Adicionar serviço</button>
      </form>
      <p className="hint">
        Não escreva observações clínicas ou dados de saúde de clientes no sistema.
      </p>
    </main>
  );
}
