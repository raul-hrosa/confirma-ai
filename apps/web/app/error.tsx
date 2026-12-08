'use client';

import { Centered } from '@/components/shell';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Centered>
      <h1>Algo deu errado</h1>
      <p>Tivemos um problema inesperado. Tente de novo em instantes.</p>
      <button type="button" onClick={reset}>
        Tentar novamente
      </button>
    </Centered>
  );
}
