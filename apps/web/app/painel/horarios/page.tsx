import { addAvailability, addBlock, removeAvailability, removeBlock } from '@/app/actions/painel';
import { Icon } from '@/components/icons';
import { Pagination } from '@/components/pagination';
import { requireProfessional } from '@/lib/auth-guard';
import { formatLocal } from '@/lib/datetime';
import { prisma } from '@/lib/db';
import { PAGE_SIZE, parsePage } from '@/lib/pagination';

const DAYS = [
  [1, 'Segunda'],
  [2, 'Terça'],
  [3, 'Quarta'],
  [4, 'Quinta'],
  [5, 'Sexta'],
  [6, 'Sábado'],
  [7, 'Domingo'],
] as const;

const ERRORS: Record<string, string> = {
  dia: 'Escolha pelo menos um dia da semana.',
  horario: 'Horário inválido. O início deve ser antes do fim.',
  conflito: 'Este horário se sobrepõe a outro já cadastrado no mesmo dia.',
  bloqueio: 'Bloqueio inválido. O início deve ser antes do fim.',
};

type Search = { erro?: string; ph?: string; pb?: string };

export default async function Horarios({ searchParams }: { searchParams: Promise<Search> }) {
  const pro = await requireProfessional();
  const { erro, ph, pb } = await searchParams;

  const whereA = { professionalId: pro.id };
  const whereB = { professionalId: pro.id, endsAt: { gt: new Date() } };
  const [countA, countB] = await Promise.all([
    prisma.availability.count({ where: whereA }),
    prisma.block.count({ where: whereB }),
  ]);
  const pagesA = Math.max(1, Math.ceil(countA / PAGE_SIZE));
  const pagesB = Math.max(1, Math.ceil(countB / PAGE_SIZE));
  const pageA = Math.min(parsePage(ph), pagesA);
  const pageB = Math.min(parsePage(pb), pagesB);
  const [availability, blocks] = await Promise.all([
    prisma.availability.findMany({
      where: whereA,
      orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }],
      skip: (pageA - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.block.findMany({
      where: whereB,
      orderBy: { startsAt: 'asc' },
      skip: (pageB - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const dayName = (n: number) => DAYS.find(([d]) => d === n)?.[1] ?? String(n);
  const hrefA = (p: number) => `/painel/horarios?ph=${p}&pb=${pageB}`;
  const hrefB = (p: number) => `/painel/horarios?ph=${pageA}&pb=${p}`;

  return (
    <main className="m-main">
      <div className="m-pt">
        <div>
          <h1>Horários</h1>
          <p>Quando você atende. Fuso horário: {pro.timezone}</p>
        </div>
      </div>
      {erro && (
        <p className="m-msg error" role="alert">
          {ERRORS[erro] ?? 'Confira os dados.'}
        </p>
      )}

      <section className="m-card">
        <div className="m-ch">
          <b>Novo horário de atendimento</b>
          <span>Marque os dias e defina o período</span>
        </div>
        <form action={addAvailability} className="m-fh f-avail">
          <fieldset className="m-wide">
            <legend>Dias da semana</legend>
            <div className="m-days">
              {DAYS.map(([n, label]) => (
                <label key={n} className="m-day">
                  <input type="checkbox" name="weekday" value={n} />
                  <span>{label.slice(0, 3)}</span>
                  <i className="m-sr"> {label}</i>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="start">Das</label>
            <input id="start" name="start" type="time" defaultValue="09:00" required />
          </div>
          <div>
            <label htmlFor="end">Às</label>
            <input id="end" name="end" type="time" defaultValue="12:00" required />
          </div>
          <button type="submit" className="m-btn">
            <Icon name="check" />
            Adicionar
          </button>
        </form>
      </section>

      <section className="m-card">
        <div className="m-ch">
          <b>Seus horários</b>
          <span>{countA} cadastrado(s)</span>
        </div>
        {countA === 0 ? (
          <div className="m-blank">
            <Icon name="clock" />
            <b>Nenhum horário ainda</b>
            <span>Sem horários, ninguém consegue agendar. Cadastre o primeiro acima.</span>
          </div>
        ) : (
          <table className="m-tbl">
            <thead>
              <tr>
                <th>Dia</th>
                <th>Das</th>
                <th>Às</th>
                <th>
                  <span className="m-sr">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {availability.map((w) => (
                <tr key={w.id}>
                  <td data-label="Dia">
                    <b>{dayName(w.weekday)}</b>
                  </td>
                  <td data-label="Das">{w.startTime}</td>
                  <td data-label="Às">{w.endTime}</td>
                  <td className="m-acts">
                    <form action={removeAvailability}>
                      <input type="hidden" name="id" value={w.id} />
                      <button
                        type="submit"
                        className="m-mini ghost"
                        aria-label={`Remover ${dayName(w.weekday)} ${w.startTime} às ${w.endTime}`}
                      >
                        Remover
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {countA > 0 && (
          <Pagination
            page={pageA}
            total={pagesA}
            count={countA}
            pageSize={PAGE_SIZE}
            href={hrefA}
          />
        )}
      </section>

      <section className="m-card">
        <div className="m-ch">
          <b>Novo bloqueio</b>
          <span>Folgas, férias e feriados</span>
        </div>
        <form action={addBlock} className="m-fh f-block">
          <div>
            <label htmlFor="bstart">Início</label>
            <input id="bstart" name="start" type="datetime-local" required />
          </div>
          <div>
            <label htmlFor="bend">Fim</label>
            <input id="bend" name="end" type="datetime-local" required />
          </div>
          <div className="m-wide">
            <label htmlFor="reason">Motivo (só você vê)</label>
            <input id="reason" name="reason" maxLength={200} />
          </div>
          <button type="submit" className="m-btn">
            <Icon name="check" />
            Bloquear
          </button>
        </form>
      </section>

      <section className="m-card">
        <div className="m-ch">
          <b>Seus bloqueios</b>
          <span>{countB} futuro(s)</span>
        </div>
        {countB === 0 ? (
          <div className="m-blank">
            <Icon name="calendar" />
            <b>Nenhum bloqueio futuro</b>
            <span>Bloqueie períodos em que você não vai atender.</span>
          </div>
        ) : (
          <table className="m-tbl">
            <thead>
              <tr>
                <th>Início</th>
                <th>Fim</th>
                <th>Motivo</th>
                <th>
                  <span className="m-sr">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {blocks.map((b) => (
                <tr key={b.id}>
                  <td data-label="Início">
                    <b>{formatLocal(b.startsAt, pro.timezone)}</b>
                  </td>
                  <td data-label="Fim">{formatLocal(b.endsAt, pro.timezone)}</td>
                  <td data-label="Motivo">{b.reason || '-'}</td>
                  <td className="m-acts">
                    <form action={removeBlock}>
                      <input type="hidden" name="id" value={b.id} />
                      <button type="submit" className="m-mini ghost">
                        Remover
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {countB > 0 && (
          <Pagination
            page={pageB}
            total={pagesB}
            count={countB}
            pageSize={PAGE_SIZE}
            href={hrefB}
          />
        )}
      </section>
    </main>
  );
}
