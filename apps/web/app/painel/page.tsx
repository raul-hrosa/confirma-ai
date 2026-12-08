import { getCurrentProfessional } from '@/lib/auth';

export default async function Painel() {
  const professional = await getCurrentProfessional();
  return (
    <main>
      <h1>Agenda de hoje</h1>
      <p className="hint">Seu link público: /p/{professional?.handle}</p>
      <p>Nenhum atendimento por enquanto.</p>
    </main>
  );
}
