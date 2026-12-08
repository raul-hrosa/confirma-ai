'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './icons';

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: '/painel', label: 'Agenda', icon: 'calendar' },
  { href: '/painel/servicos', label: 'Serviços', icon: 'list' },
  { href: '/painel/horarios', label: 'Horários', icon: 'clock' },
  { href: '/painel/clientes', label: 'Clientes', icon: 'users' },
  { href: '/painel/configuracoes', label: 'Ajustes', icon: 'sliders' },
];

export function PainelNav({ variant }: { variant: 'side' | 'tabs' }) {
  const path = usePathname();
  return (
    <nav className={variant === 'side' ? 'side-nav' : 'tabbar'} aria-label="Painel">
      {ITEMS.map((i) => {
        const current = i.href === '/painel' ? path === '/painel' : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={current ? 'page' : undefined}>
            <Icon name={i.icon} />
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
