'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './icons';

type Item = { href: string; label: string; icon: IconName };

const MAIN: Item[] = [
  { href: '/painel', label: 'Resumo', icon: 'dash' },
  { href: '/painel/agenda', label: 'Agenda', icon: 'calendar' },
  { href: '/painel/clientes', label: 'Clientes', icon: 'users' },
  { href: '/painel/servicos', label: 'Serviços', icon: 'list' },
];
const CONFIG: Item[] = [
  { href: '/painel/horarios', label: 'Horários', icon: 'clock' },
  { href: '/painel/configuracoes', label: 'Ajustes', icon: 'cog' },
];

export type NavVariant = 'main' | 'config' | 'tabs' | 'bar';

export function PainelNav({ variant }: { variant: NavVariant }) {
  const path = usePathname();
  const items = variant === 'config' ? CONFIG : variant === 'bar' ? [...MAIN, ...CONFIG] : MAIN;
  const cls = variant === 'tabs' ? 'm-tabs' : variant === 'bar' ? 'm-tabbar' : 'm-nav';
  const label =
    variant === 'tabs'
      ? 'Seções'
      : variant === 'bar'
        ? 'Painel'
        : variant === 'config'
          ? 'Configurações'
          : 'Principal';
  return (
    <nav className={cls} aria-label={label}>
      {items.map((i) => {
        const current = i.href === '/painel' ? path === '/painel' : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={variant === 'tabs' ? 'm-tab' : undefined}
            aria-current={current ? 'page' : undefined}
          >
            {variant !== 'tabs' && <Icon name={i.icon} />}
            {variant === 'bar' ? <span>{i.label}</span> : i.label}
          </Link>
        );
      })}
    </nav>
  );
}
