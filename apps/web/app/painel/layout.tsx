import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { logout } from '@/app/actions/auth';
import { getCurrentProfessional } from '@/lib/auth';

export default async function PainelLayout({ children }: { children: ReactNode }) {
  const professional = await getCurrentProfessional();
  if (!professional) redirect('/entrar');
  return (
    <>
      <header style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem' }}>
        <strong>{professional.name}</strong>
        <form action={logout}>
          <button type="submit" className="link">
            Sair
          </button>
        </form>
      </header>
      {children}
    </>
  );
}
