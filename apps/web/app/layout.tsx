import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Agenda',
  description: 'Agendamento simples com confirmação por WhatsApp para profissionais autônomos.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <Analytics />
        <footer className="site-footer">
          <Link href="/privacidade">Privacidade</Link> · <Link href="/termos">Termos de uso</Link>
        </footer>
      </body>
    </html>
  );
}
