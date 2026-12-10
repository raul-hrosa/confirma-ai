import { createService, deleteService, toggleService } from '@/app/actions/painel';
import { Icon } from '@/components/icons';
import { MaskedInput } from '@/components/masked-input';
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
    <main className="m-main">
      <div className="m-pt">
        <div>
          <h1>Serviços</h1>
          <p>O que seus clientes podem agendar pelo seu link.</p>
        </div>
      </div>

      {erro && (
        <p className="m-msg error" role="alert">
          {erro === 'em-uso'
            ? 'Este serviço já tem atendimentos. Desative-o em vez de excluir.'
            : 'Confira os dados. A duração deve ter de 5 a 480 minutos.'}
        </p>
      )}

      <section className="m-card">
        <div className="m-ch">
          <b>Novo serviço</b>
          <span>Não escreva dados de saúde de clientes.</span>
        </div>
        <form action={createService} className="m-fh f4">
          <div>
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
            <div className="m-suffix">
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
            <div className="m-prefix">
              <span>R$</span>
              <MaskedInput kind="money" id="price" name="price" placeholder="80,00" />
            </div>
          </div>
          <button type="submit" className="m-btn">
            <Icon name="check" />
            Adicionar
          </button>
        </form>
      </section>

      <section className="m-card">
        <div className="m-ch">
          <b>Seus serviços</b>
          <span>{count} cadastrado(s)</span>
        </div>
        {count === 0 ? (
          <div className="m-blank">
            <Icon name="list" />
            <b>Nenhum serviço ainda</b>
            <span>Cadastre o primeiro acima para abrir sua agenda.</span>
          </div>
        ) : (
          <table className="m-tbl">
            <thead>
              <tr>
                <th>Serviço</th>
                <th>Duração</th>
                <th>Preço</th>
                <th>Status</th>
                <th>
                  <span className="m-sr">Ações</span>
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
                    <span className={s.active ? 'm-pill ok' : 'm-pill off'}>
                      {s.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="m-acts">
                    <form action={toggleService}>
                      <input type="hidden" name="id" value={s.id} />
                      <button type="submit" className="m-mini sec">
                        {s.active ? 'Desativar' : 'Ativar'}
                      </button>
                    </form>
                    <form action={deleteService}>
                      <input type="hidden" name="id" value={s.id} />
                      <button type="submit" className="m-mini ghost">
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
