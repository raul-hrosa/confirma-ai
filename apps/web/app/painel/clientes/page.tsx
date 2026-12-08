import { deleteClient } from '@/app/actions/painel';
import { Icon, initialsOf } from '@/components/icons';
import { Pagination } from '@/components/pagination';
import { requireProfessional } from '@/lib/auth-guard';
import { prisma } from '@/lib/db';
import { formatPhone } from '@/lib/format';
import { PAGE_SIZE, parsePage } from '@/lib/pagination';

export default async function Clientes({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; pagina?: string }>;
}) {
  const pro = await requireProfessional();
  const { ok, pagina } = await searchParams;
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
    <main className="wide">
      <div className="page-title">
        <div>
          <h1>Clientes</h1>
          <p className="hint">
            Guardamos só nome e telefone. &quot;Excluir dados&quot; apaga o cadastro e todos os
            atendimentos do cliente de forma definitiva.
          </p>
        </div>
      </div>
      {ok && (
        <p className="ok" role="status">
          Dados do cliente excluídos.
        </p>
      )}

      <section className="panel table-panel">
        <div className="ph">
          <b>Seus clientes</b>
          <span>{count} cadastrado(s)</span>
        </div>
        {count === 0 ? (
          <div className="blank">
            <Icon name="users" />
            <b>Nenhum cliente ainda</b>
            <span>Os clientes aparecem aqui depois do primeiro agendamento.</span>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>WhatsApp</th>
                <th>Atendimentos</th>
                <th>Lembretes</th>
                <th>
                  <span className="sr">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td data-label="Cliente">
                    <span className="who-cell">
                      <span className="av sm">{initialsOf(c.name)}</span>
                      <b>{c.name}</b>
                    </span>
                  </td>
                  <td data-label="WhatsApp">{formatPhone(c.phone)}</td>
                  <td data-label="Atendimentos">{c._count.appointments}</td>
                  <td data-label="Lembretes">
                    <span className={c.reminderConsentAt ? 'badge ok' : 'badge DONE'}>
                      {c.reminderConsentAt ? 'Aceitou' : 'Sem aceite'}
                    </span>
                  </td>
                  <td className="acts">
                    <form action={deleteClient}>
                      <input type="hidden" name="id" value={c.id} />
                      <button
                        type="submit"
                        className="mini ghost"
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
