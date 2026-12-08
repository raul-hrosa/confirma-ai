import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <h1>Agenda</h1>
      <p>
        Um link de agendamento para a sua bio do Instagram e do WhatsApp. Seus clientes escolhem o
        horário e confirmam a presença sem troca de mensagens.
      </p>
      <p>
        <Link href="/cadastro">Criar minha agenda</Link> · <Link href="/entrar">Entrar</Link>
      </p>
    </main>
  );
}
