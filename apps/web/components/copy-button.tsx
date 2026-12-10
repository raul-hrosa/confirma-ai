'use client';

import { useState } from 'react';
import { Icon } from './icons';

/** Copies an absolute URL built from a path on this site. */
export function CopyButton({ path, label = 'Copiar link' }: { path: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="m-btn out"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(`${window.location.origin}${path}`);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          setDone(false);
        }
      }}
    >
      <Icon name={done ? 'check' : 'copy'} />
      <span aria-live="polite">{done ? 'Link copiado' : label}</span>
    </button>
  );
}
