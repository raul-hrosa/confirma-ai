import { createService, deleteService, toggleService } from '@/app/actions/painel';
import { Icon } from '@/components/icons';
import { Pagination } from '@/components/pagination';
import { requireProfessional } from '@/lib/auth-guard';
import { prisma } from '@/lib/db';
import { PAGE_SIZE, parsePage } from '@/lib/pagination';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export default async function Servicos({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; pagina?: string }>;
}) {
  const pro = await requireProfessional();
  const { erro, pagina } = await searchParams;
  const where = { professionalId: pro.id };
  const count = await prisma.service.count({ where });
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const page = Math.min(parsePage(pagina), pages);
  const services = await prisma.service.findMany({
    where,
    orderBy: { name: 'asc' },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return (
    <main className="wide">
      <div className="page-title">
        <div>
          <h1>Serviços</h1>
          <p className="hint">O que seus clientes podem agendar pelo seu link.</p>
        </div>
      </div>

      {erro && (
        <p className="error" role="alert">
          {erro === 'em-uso'
            ? 'Este serviço já tem atendimentos. Desative-o em vez de excluir.'
            : 'Confira os dados. A duração deve ter de 5 a 480 minutos.'}
        </p>
      )}

      <section className="panel">
        <div className="ph">
          <b>Novo serviço</b>
          <span>Não escreva dados de saúde de clientes.</span>
        </div>
        <form action={createService} className="fh">
          <div className="f-name">
            <label htmlFor="name">Nome</label>
            <input
              id="name"
              name="name"
              required
              maxLength={80}
              placeholder="Ex.: Sessão de 50 min"
            />
          </div>
          <div>
            <label htmlFor="durationMin">Duração</label>
            <div className="in-suffix">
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
              <span>min</span>
            </div>
          </div>
          <div>
            <label htmlFor="price">Preço (opcional)</label>
            <div className="in-prefix">
              <span>R$</span>
              <input id="price" name="price" inputMode="decimal" placeholder="80,00" />
            </div>
          </div>
          <button type="submit">
            <Icon name="check" />
            Adicionar
          </button>
        </form>
      </section>

      <section className="panel table-panel">
        <div className="ph">
          <b>Seus serviços</b>
          <span>{count} cadastrado(s)</span>
        </div>
        {count === 0 ? (
          <div className="blank">
            <Icon name="list" />
            <b>Nenhum serviço ainda</b>
            <span>Cadastre o primeiro acima para abrir sua agenda.</span>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Serviço</th>
                <th>Duração</th>
                <th>Preço</th>
                <th>Status</th>
                <th>
                  <span className="sr">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id} className={s.active ? undefined : 'off'}>
                  <td data-label="Serviço">
                    <b>{s.name}</b>
                  </td>
                  <td data-label="Duração">{s.durationMin} min</td>
                  <td data-label="Preço">
                    {s.priceCents != null ? brl.format(s.priceCents / 100) : 'Sem preço'}
                  </td>
                  <td data-label="Status">
                    <span className={s.active ? 'badge ok' : 'badge DONE'}>
                      {s.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="acts">
                    <form action={toggleService}>
                      <input type="hidden" name="id" value={s.id} />
                      <button type="submit" className="mini sec">
                        {s.active ? 'Desativar' : 'Ativar'}
                      </button>
                    </form>
                    <form action={deleteService}>
                      <input type="hidden" name="id" value={s.id} />
                      <button type="submit" className="mini ghost">
                        Excluir
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {count > 0 && (
          <Pagination
            page={page}
            total={pages}
            count={count}
            pageSize={PAGE_SIZE}
            href={(p) => `/painel/servicos?pagina=${p}`}
          />
        )}
      </section>
    </main>
  );
}
