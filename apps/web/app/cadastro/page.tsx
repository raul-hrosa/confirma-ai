import Link from 'next/link';
import { Centered } from '@/components/shell';
import { signUp } from '@/app/actions/auth';

const ERRORS: Record<string, string> = {
  name: 'Informe seu nome.',
  handle: 'Apelido inválido. Use de 3 a 30 letras minúsculas, números ou hífen.',
  email: 'Informe um e-mail válido.',
  'handle-em-uso': 'Este apelido já está em uso. Escolha outro.',
  muitas: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
};

export default async function Cadastro({
  searchParams,
}: {
  searchParams: Promise<{ enviado?: string; erro?: string }>;
}) {
  const { enviado, erro } = await searchParams;
  return (
    <Centered>
      <h1>Criar minha agenda</h1>
      {enviado ? (
        <p className="ok" role="status">
          Pronto! Enviamos um link de acesso para o seu e-mail. Ele vale por 15 minutos.
        </p>
      ) : (
        <form action={signUp}>
          {erro && (
            <p className="error" role="alert">
              {ERRORS[erro] ?? 'Confira os dados e tente de novo.'}
            </p>
          )}
          <label htmlFor="name">Seu nome</label>
          <input id="name" name="name" autoComplete="name" required maxLength={80} />
          <label htmlFor="handle">Apelido do seu link</label>
          <input
            id="handle"
            name="handle"
            required
            minLength={3}
            maxLength={30}
            pattern="[a-z0-9\-]+"
            autoCapitalize="none"
            aria-describedby="handle-hint"
          />
          <p id="handle-hint" className="hint">
            Seu link será /p/apelido. Só letras minúsculas, números e hífen.
          </p>
          <label htmlFor="email">Seu e-mail</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
          <button type="submit">Criar e receber link de acesso</button>
        </form>
      )}
      <p className="hint">
        Já tem conta? <Link href="/entrar">Entrar</Link>
      </p>
    </Centered>
  );
}
