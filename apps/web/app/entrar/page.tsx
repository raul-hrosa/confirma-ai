import Link from 'next/link';
import { requestLogin } from '@/app/actions/auth';
import { Icon } from '@/components/icons';
import { AuthShell, LinkSent } from '@/components/shell';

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
  if (enviado) {
    return (
      <AuthShell title="Link enviado" subtitle="Falta só um toque.">
        <LinkSent>
          <p className="hint" style={{ textAlign: 'center' }}>
            Se este e-mail tiver uma conta, enviamos um link de acesso. Ele vale por 15 minutos e só
            pode ser usado uma vez.
          </p>
        </LinkSent>
        <Link className="btn out" href="/entrar">
          <Icon name="left" />
          Usar outro e-mail
        </Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Entrar" subtitle="Acesse sua agenda.">
      <form action={requestLogin}>
        {erro && (
          <p className="error" role="alert">
            {ERRORS[erro] ?? 'Algo deu errado.'}
          </p>
        )}
        <label htmlFor="email">Seu e-mail</label>
        <div className="in">
          <Icon name="mail" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="voce@exemplo.com"
            required
          />
        </div>
        <p className="hint">Enviamos um link de acesso. Sem senha para lembrar.</p>
        <button type="submit">Receber link de acesso</button>
      </form>
      <p className="alt">
        Ainda não tem conta? <Link href="/cadastro">Criar minha agenda</Link>
      </p>
    </AuthShell>
  );
}
