'use client';

import { useSyncExternalStore } from 'react';
import { Icon } from './icons';

const KEY = 'confirma-tema';
const listeners = new Set<() => void>();

/** Run before first paint (see the painel layout) so the saved theme does not flash. */
export const THEME_BOOT = `try{if(localStorage.getItem('${KEY}')==='dark')document.documentElement.dataset.painelTema='dark'}catch(e){}`;

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const isDark = () => document.documentElement.dataset.painelTema === 'dark';

/** Switches the painel between light and dark. The choice stays in this browser only. */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return (
    <button
      type="button"
      className="m-ib"
      aria-pressed={dark}
      aria-label="Tema escuro"
      title="Tema escuro"
      onClick={() => {
        const next = !dark;
        document.documentElement.dataset.painelTema = next ? 'dark' : 'light';
        try {
          localStorage.setItem(KEY, next ? 'dark' : 'light');
        } catch {
          /* private mode: the choice lasts until the page closes */
        }
        listeners.forEach((l) => l());
      }}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  );
}
