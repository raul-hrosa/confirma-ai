import Link from 'next/link';
import { Centered } from '@/components/shell';

export default function NotFound() {
  return (
    <Centered>
      <h1>Página não encontrada</h1>
      <p>Confira o endereço ou volte para o início.</p>
      <Link className="btn" href="/">
        Ir para o início
      </Link>
    </Centered>
  );
}
