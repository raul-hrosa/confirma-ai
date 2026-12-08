import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

const font = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font', display: 'swap' });

export const metadata: Metadata = {
  title: 'Confirma',
  description: 'Agendamento simples com confirmação por WhatsApp para profissionais autônomos.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={font.variable}>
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
