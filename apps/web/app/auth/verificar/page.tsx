import { verifyLogin } from '@/app/actions/auth';

// The token is only consumed by the POST below, never by this GET, so e-mail
// scanners that prefetch links cannot burn it.
export default async function Verificar({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <main>
      <h1>Entrar na Agenda</h1>
      {token ? (
        <form action={verifyLogin}>
          <input type="hidden" name="token" value={token} />
          <p>Confirme para acessar o seu painel.</p>
          <button type="submit">Entrar</button>
        </form>
      ) : (
        <p className="error" role="alert">
          Link inválido.
        </p>
      )}
    </main>
  );
}
