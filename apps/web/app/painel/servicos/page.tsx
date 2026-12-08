import { createService, deleteService, toggleService } from '@/app/actions/painel';
import { Icon, type IconName } from '@/components/icons';
import { requireProfessional } from '@/lib/auth-guard';
import { prisma } from '@/lib/db';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const ICONS: IconName[] = ['zap', 'calendar', 'user'];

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
  const activeCount = services.filter((s) => s.active).length;

  return (
    <main className="wide">
      <div className="page-title">
        <div>
          <h1>Serviços</h1>
          <p className="hint">O que seus clientes podem agendar pelo seu link.</p>
        </div>
        <span className="pill">
          {activeCount} ativo{activeCount === 1 ? '' : 's'} de {services.length}
        </span>
      </div>

      {erro && (
        <p className="error" role="alert">
          {erro === 'em-uso'
            ? 'Este serviço já tem atendimentos. Desative-o em vez de excluir.'
            : 'Confira os dados. A duração deve ter de 5 a 480 minutos.'}
        </p>
      )}

      <div className="cols">
        <section className="panel">
          <div className="ph">
            <b>Seus serviços</b>
            <span>{services.length} cadastrado(s)</span>
          </div>
          {services.length === 0 ? (
            <div className="blank">
              <Icon name="list" />
              <b>Nenhum serviço ainda</b>
              <span>Cadastre o primeiro ao lado para abrir sua agenda.</span>
            </div>
          ) : (
            services.map((s, i) => (
              <article key={s.id} className={s.active ? 'svc-row' : 'svc-row off'}>
                <span className="ic">
                  <Icon name={ICONS[i % ICONS.length] ?? 'zap'} />
                </span>
                <div className="info">
                  <b>{s.name}</b>
                  <span>
                    {s.durationMin} min
                    {s.priceCents != null ? ` · ${brl.format(s.priceCents / 100)}` : ' · Sem preço'}
                  </span>
                </div>
                <span className={s.active ? 'badge ok' : 'badge DONE'}>
                  {s.active ? 'Ativo' : 'Inativo'}
                </span>
                <div className="acts">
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
                </div>
              </article>
            ))
          )}
        </section>

        <aside className="rail">
          <section className="panel">
            <div className="ph">
              <b>Novo serviço</b>
            </div>
            <form action={createService} className="fp">
              <label htmlFor="name">Nome</label>
              <input
                id="name"
                name="name"
                required
                maxLength={80}
                placeholder="Ex.: Sessão de 50 min"
              />
              <div className="two">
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
              </div>
              <button type="submit">
                <Icon name="check" />
                Adicionar serviço
              </button>
            </form>
          </section>
          <div className="note">
            <Icon name="shield" />
            <span>Não escreva observações clínicas ou dados de saúde de clientes no sistema.</span>
          </div>
        </aside>
      </div>
    </main>
  );
}
