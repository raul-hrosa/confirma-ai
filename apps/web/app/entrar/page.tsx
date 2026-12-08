import Link from 'next/link';
import { Centered } from '@/components/shell';
import { requestLogin } from '@/app/actions/auth';

const ERRORS: Record<string, string> = {
  email: 'Informe um e-mail válido.',
  muitas: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  link: 'Este link expirou ou já foi usado. Peça um novo.',
};

export default async function Entrar({
  searchParams,
}: {
  searchParams: Promise<{ enviado?: string; erro?: string }>;
}) {
  const { enviado, erro } = await searchParams;
  return (
    <Centered>
      <h1>Entrar</h1>
      {enviado ? (
        <p className="ok" role="status">
          Se este e-mail tiver uma conta, enviamos um link de acesso. Ele vale por 15 minutos.
        </p>
      ) : (
        <form action={requestLogin}>
          {erro && (
            <p className="error" role="alert">
              {ERRORS[erro] ?? 'Algo deu errado.'}
            </p>
          )}
          <label htmlFor="email">Seu e-mail</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
          <button type="submit">Receber link de acesso</button>
        </form>
      )}
      <p className="hint">
        Ainda não tem conta? <Link href="/cadastro">Criar minha agenda</Link>
      </p>
    </Centered>
  );
}
