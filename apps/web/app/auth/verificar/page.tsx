import { verifyLogin } from '@/app/actions/auth';
import { Icon } from '@/components/icons';
import { AuthShell } from '@/components/shell';

// The token is only consumed by the POST below, never by this GET, so e-mail
// scanners that prefetch links cannot burn it.
export default async function Verificar({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Entrar no Confirma" subtitle="Confirme para acessar o seu painel.">
      {token ? (
        <form action={verifyLogin}>
          <input type="hidden" name="token" value={token} />
          <button type="submit">
            <Icon name="check" />
            Entrar
          </button>
        </form>
      ) : (
        <p className="error" role="alert">
          Link inválido.
        </p>
      )}
    </AuthShell>
  );
}
