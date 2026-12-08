import { deleteClient } from '@/app/actions/painel';
import { requireProfessional } from '@/lib/auth-guard';
import { initialsOf } from '@/components/icons';
import { prisma } from '@/lib/db';
import { formatPhone } from '@/lib/format';

export default async function Clientes({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const pro = await requireProfessional();
  const { ok } = await searchParams;
  const clients = await prisma.client.findMany({
    where: { professionalId: pro.id },
    orderBy: { name: 'asc' },
    include: { _count: { select: { appointments: true } } },
  });

  return (
    <main className="wide">
      <h1>Clientes</h1>
      {ok && (
        <p className="ok" role="status">
          Dados do cliente excluídos.
        </p>
      )}
      <p className="hint">
        Guardamos só nome e telefone. Se um cliente pedir a exclusão dos dados, use &quot;Excluir
        dados&quot;: o cadastro e todos os atendimentos dele são apagados de forma definitiva.
      </p>
      {clients.length === 0 ? (
        <p>Nenhum cliente ainda.</p>
      ) : (
        <ul className="list">
          {clients.map((c) => (
            <li key={c.id}>
              <div className="av sm">{initialsOf(c.name)}</div>
              <div style={{ flex: 1 }}>
                <strong>{c.name}</strong>
                <div className="hint">
                  {formatPhone(c.phone)} · {c._count.appointments} atendimento(s)
                  {c.reminderConsentAt ? ' · aceitou lembretes' : ''}
                </div>
              </div>
              <form action={deleteClient}>
                <input type="hidden" name="id" value={c.id} />
                <button type="submit" className="link" aria-label={`Excluir dados de ${c.name}`}>
                  Excluir dados
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
