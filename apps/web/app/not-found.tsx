import Link from 'next/link';

export default function NotFound() {
  return (
    <main>
      <h1>Página não encontrada</h1>
      <p>Confira o endereço ou volte para o início.</p>
      <p>
        <Link href="/">Ir para o início</Link>
      </p>
    </main>
  );
}
