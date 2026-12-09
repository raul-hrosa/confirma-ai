import Link from 'next/link';
import { signUp } from '@/app/actions/auth';
import { Icon } from '@/components/icons';
import { AuthShell, LinkSent, Note } from '@/components/shell';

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
  if (enviado) {
    return (
      <AuthShell title="Conta criada" subtitle="Falta só um toque.">
        <LinkSent>
          <p className="hint" style={{ textAlign: 'center' }}>
            Pronto! Enviamos um link de acesso para o seu e-mail. Ele vale por 15 minutos.
          </p>
        </LinkSent>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Criar minha agenda" subtitle="Leva um minuto. Sem cartão e sem senha.">
      <form action={signUp}>
        {erro && (
          <p className="error" role="alert">
            {ERRORS[erro] ?? 'Confira os dados e tente de novo.'}
          </p>
        )}
        <label htmlFor="name">Seu nome</label>
        <div className="in">
          <Icon name="user" />
          <input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Como seus clientes te conhecem"
            required
            maxLength={80}
          />
        </div>
        <label htmlFor="handle">Apelido do seu link</label>
        <div className="in">
          <Icon name="link" />
          <span className="pre">/p/</span>
          <input
            id="handle"
            name="handle"
            placeholder="seu-nome"
            required
            minLength={3}
            maxLength={30}
            pattern="[a-z0-9\-]+"
            autoCapitalize="none"
            aria-describedby="handle-hint"
          />
        </div>
        <p id="handle-hint" className="hint">
          Seu link será /p/apelido. De 3 a 30 letras minúsculas, números ou hífen.
        </p>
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
        <button type="submit">Criar e receber link de acesso</button>
      </form>
      <p className="alt">
        Já tem conta? <Link href="/entrar">Entrar</Link>
      </p>
      <Note>Guardamos só nome e e-mail. Dados de clientes ficam só com você.</Note>
    </AuthShell>
  );
}
