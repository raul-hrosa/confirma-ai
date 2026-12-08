import { addAvailability, addBlock, removeAvailability, removeBlock } from '@/app/actions/painel';
import { requireProfessional } from '@/lib/auth-guard';
import { formatLocal } from '@/lib/datetime';
import { prisma } from '@/lib/db';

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

export default async function Horarios({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const pro = await requireProfessional();
  const { erro } = await searchParams;
  const [availability, blocks] = await Promise.all([
    prisma.availability.findMany({
      where: { professionalId: pro.id },
      orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }],
    }),
    prisma.block.findMany({
      where: { professionalId: pro.id, endsAt: { gt: new Date() } },
      orderBy: { startsAt: 'asc' },
    }),
  ]);

  return (
    <main>
      <h1>Horários de atendimento</h1>
      <p className="hint">Fuso horário: {pro.timezone}</p>
      {erro && (
        <p className="error" role="alert">
          {ERRORS[erro] ?? 'Confira os dados.'}
        </p>
      )}

      {DAYS.map(([n, label]) => {
        const windows = availability.filter((a) => a.weekday === n);
        return (
          <section key={n}>
            <h2>{label}</h2>
            {windows.length === 0 ? (
              <p className="hint">Sem atendimento</p>
            ) : (
              <ul className="list">
                {windows.map((w) => (
                  <li key={w.id}>
                    <span>
                      {w.startTime} às {w.endTime}
                    </span>
                    <form action={removeAvailability}>
                      <input type="hidden" name="id" value={w.id} />
                      <button
                        type="submit"
                        className="link"
                        aria-label={`Remover ${label} ${w.startTime} às ${w.endTime}`}
                      >
                        Remover
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <h2>Adicionar horário</h2>
      <form action={addAvailability}>
        <fieldset>
          <legend>Dias da semana</legend>
          {DAYS.map(([n, label]) => (
            <label key={n} className="check">
              <input type="checkbox" name="weekday" value={n} /> {label}
            </label>
          ))}
        </fieldset>
        <label htmlFor="start">Das</label>
        <input id="start" name="start" type="time" defaultValue="09:00" required />
        <label htmlFor="end">Às</label>
        <input id="end" name="end" type="time" defaultValue="12:00" required />
        <button type="submit">Adicionar</button>
      </form>

      <h2>Bloqueios (folgas e feriados)</h2>
      {blocks.length === 0 ? (
        <p className="hint">Nenhum bloqueio futuro.</p>
      ) : (
        <ul className="list">
          {blocks.map((b) => (
            <li key={b.id}>
              <span>
                {formatLocal(b.startsAt, pro.timezone)} até {formatLocal(b.endsAt, pro.timezone)}
                {b.reason && <span className="hint"> · {b.reason}</span>}
              </span>
              <form action={removeBlock}>
                <input type="hidden" name="id" value={b.id} />
                <button type="submit" className="link">
                  Remover
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form action={addBlock}>
        <label htmlFor="bstart">Início</label>
        <input id="bstart" name="start" type="datetime-local" required />
        <label htmlFor="bend">Fim</label>
        <input id="bend" name="end" type="datetime-local" required />
        <label htmlFor="reason">Motivo (só você vê)</label>
        <input id="reason" name="reason" maxLength={200} />
        <button type="submit">Bloquear período</button>
      </form>
    </main>
  );
}
