import Link from 'next/link';
import { Centered } from '@/components/shell';

export default function Home() {
  return (
    <Centered>
      <h1>Seu link de agendamento, com confirmação no WhatsApp</h1>
      <p>
        Coloque um link na bio do Instagram e do WhatsApp. Seus clientes escolhem o horário e
        confirmam a presença sem troca de mensagens.
      </p>
      <Link className="btn" href="/cadastro">
        Criar minha agenda
      </Link>
      <Link className="btn out" href="/entrar">
        Entrar
      </Link>
    </Centered>
  );
}
