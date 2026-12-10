import { Quicksand, Roboto } from 'next/font/google';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { logout } from '@/app/actions/auth';
import { Icon, initialsOf } from '@/components/icons';
import { PainelNav } from '@/components/painel-nav';
import { THEME_BOOT, ThemeToggle } from '@/components/theme-toggle';
import { getCurrentProfessional } from '@/lib/auth';
import './painel.css';

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-roboto',
  display: 'swap',
});
const quicksand = Quicksand({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-quicksand',
  display: 'swap',
});

function MLogo() {
  return (
    <span className="m-logo">
      <i>
        <Icon name="check" />
      </i>
      Confirma
    </span>
  );
}

export default async function PainelLayout({ children }: { children: ReactNode }) {
  const professional = await getCurrentProfessional();
  if (!professional) redirect('/entrar');
  return (
    <div className={`m-app ${roboto.variable} ${quicksand.variable}`}>
      <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      <aside className="m-side" aria-label="Menu lateral">
        <MLogo />
        <div className="m-ws">
          <b>{professional.name}</b>
          <span>/p/{professional.handle}</span>
        </div>
        <p className="m-grp">Principal</p>
        <PainelNav variant="main" />
        <p className="m-grp">Configurações</p>
        <PainelNav variant="config" />
        <Link className="m-plan" href={`/p/${professional.handle}`} target="_blank">
          <Icon name="link" />
          Abrir minha página
        </Link>
      </aside>
      <div>
        <header className="m-top">
          <MLogo />
          <PainelNav variant="tabs" />
          <span className="m-sp" />
          <ThemeToggle />
          <form action={logout}>
            <button type="submit" className="m-ib" aria-label="Sair" title="Sair">
              <Icon name="logout" />
            </button>
          </form>
          <span className="m-av" aria-hidden="true">
            {initialsOf(professional.name)}
          </span>
        </header>
        {children}
      </div>
      <PainelNav variant="bar" />
    </div>
  );
}
