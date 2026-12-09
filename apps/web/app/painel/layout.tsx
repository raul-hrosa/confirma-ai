import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { logout } from '@/app/actions/auth';
import { Logo, initialsOf } from '@/components/icons';
import { PainelNav } from '@/components/painel-nav';
import { getCurrentProfessional } from '@/lib/auth';

export default async function PainelLayout({ children }: { children: ReactNode }) {
  const professional = await getCurrentProfessional();
  if (!professional) redirect('/entrar');
  return (
    <div className="app">
      <aside className="side" aria-label="Menu lateral">
        <Logo />
        <PainelNav variant="side" />
        <div className="me">
          <div className="av sm">{initialsOf(professional.name)}</div>
          <div>
            <b>{professional.name}</b>
            <form action={logout}>
              <button type="submit" className="link">
                Sair
              </button>
            </form>
          </div>
        </div>
      </aside>
      <div>
        <header className="topbar">
          <Logo />
          <form action={logout}>
            <button type="submit" className="link">
              Sair
            </button>
          </form>
        </header>
        <div className="content">{children}</div>
      </div>
      <PainelNav variant="tabs" />
    </div>
  );
}
