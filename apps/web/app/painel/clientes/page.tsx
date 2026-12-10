import { createClient, deleteClient } from '@/app/actions/painel';
import { Icon, initialsOf } from '@/components/icons';
import { MaskedInput } from '@/components/masked-input';
import { Pagination } from '@/components/pagination';
import { requireProfessional } from '@/lib/auth-guard';
import { prisma } from '@/lib/db';
import { formatPhone } from '@/lib/format';
import { PAGE_SIZE, parsePage } from '@/lib/pagination';

export default async function Clientes({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; pagina?: string }>;
}) {
  const pro = await requireProfessional();
  const { ok, erro, pagina } = await searchParams;
  const where = { professionalId: pro.id };
  const count = await prisma.client.count({ where });
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const page = Math.min(parsePage(pagina), pages);
  const clients = await prisma.client.findMany({
    where,
    orderBy: { name: 'asc' },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: { _count: { select: { appointments: true } } },
  });

  return (
    <main className="m-main">
      <div className="m-pt">
        <div>
          <h1>Clientes</h1>
          <p>
            Guardamos nome, telefone e, se o cliente quiser, o e-mail. &quot;Excluir dados&quot;
            apaga o cadastro e todos os atendimentos do cliente de forma definitiva.
          </p>
        </div>
      </div>
      {ok && (
        <p className="m-msg ok" role="status">
          {ok === 'novo' ? 'Cliente salvo.' : 'Dados do cliente excluídos.'}
        </p>
      )}
      {erro && (
        <p className="m-msg error" role="alert">
          Confira o nome, o telefone (com DDD) e o e-mail.
        </p>
      )}

      <section className="m-card">
        <div className="m-ch">
          <div>
            <h2>Novo cliente</h2>
            <p>Só nome e telefone são obrigatórios. Nunca registre dados de saúde.</p>
          </div>
        </div>
        <form action={createClient} className="m-fh f3c">
          <div>
            <label htmlFor="cname">Nome</label>
            <input
              id="cname"
              name="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor="cphone">WhatsApp com DDD</label>
            <MaskedInput
              kind="phone"
              id="cphone"
              name="phone"
              required
              placeholder="(11) 91234-5678"
            />
          </div>
          <div>
            <label htmlFor="cemail">E-mail (opcional)</label>
            <input id="cemail" name="email" type="email" maxLength={254} autoComplete="off" />
          </div>
          <button type="submit" className="m-btn">
            <Icon name="plus" />
            Adicionar
          </button>
        </form>
      </section>

      <section className="m-card">
        <div className="m-ch">
          <b>Seus clientes</b>
          <span>{count} cadastrado(s)</span>
        </div>
        {count === 0 ? (
          <div className="m-blank">
            <Icon name="users" />
            <b>Nenhum cliente ainda</b>
            <span>Os clientes aparecem aqui depois do primeiro agendamento.</span>
          </div>
        ) : (
          <table className="m-tbl">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>WhatsApp</th>
                <th>Atendimentos</th>
                <th>E-mail</th>
                <th>Lembretes</th>
                <th>
                  <span className="m-sr">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td data-label="Cliente">
                    <span className="m-who">
                      <span className={`m-ava c${c.name.length % 6}`}>{initialsOf(c.name)}</span>
                      <b>{c.name}</b>
                    </span>
                  </td>
                  <td data-label="WhatsApp">{formatPhone(c.phone)}</td>
                  <td data-label="Atendimentos">{c._count.appointments}</td>
                  <td data-label="E-mail">{c.email ?? 'não informado'}</td>
                  <td data-label="Lembretes">
                    <span className={c.reminderConsentAt ? 'm-pill ok' : 'm-pill off'}>
                      {c.reminderConsentAt ? 'Aceitou' : 'Sem aceite'}
                    </span>
                  </td>
                  <td className="m-acts">
                    <form action={deleteClient}>
                      <input type="hidden" name="id" value={c.id} />
                      <button
                        type="submit"
                        className="m-mini ghost"
                        aria-label={`Excluir dados de ${c.name}`}
                      >
                        Excluir dados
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
            href={(p) => `/painel/clientes?pagina=${p}`}
          />
        )}
      </section>
    </main>
  );
}
