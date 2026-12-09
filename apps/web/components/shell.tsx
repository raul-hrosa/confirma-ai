import type { ReactNode } from 'react';
import { initialsOf, Icon, Logo } from './icons';

/** Public/client pages: brand-colored hero with the professional, white sheet on top. */
export function Shell({
  title,
  subtitle,
  proName,
  badge,
  children,
}: {
  title?: string;
  subtitle?: string;
  proName?: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="shell">
      <header className="hero">
        <div className="brandrow">
          <Logo />
          {badge}
        </div>
        {proName ? (
          <div className="pro">
            <div className="av xl">{initialsOf(proName)}</div>
            <div>
              <h1>{title ?? proName}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
        ) : (
          <div className="pro">
            <div>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
        )}
      </header>
      <main className="sheetwrap">{children}</main>
    </div>
  );
}

/** Centered card for login, signup and home. */
export function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="centered">
      <header className="logo-top">
        <Logo />
      </header>
      <main className="card pad">{children}</main>
    </div>
  );
}

export function Note({ children, tone }: { children: ReactNode; tone?: 'bad' }) {
  return (
    <div
      className={tone === 'bad' ? 'note bad' : 'note'}
      role={tone === 'bad' ? 'alert' : 'status'}
    >
      <Icon name={tone === 'bad' ? 'info' : 'shield'} />
      <span>{children}</span>
    </div>
  );
}

/** Login, signup and link verification: blue hero on mobile, split screen on desktop. */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="auth">
      <header className="auth-hero">
        <Logo />
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </header>
      <aside className="auth-pane" aria-hidden="true">
        <Logo />
        <h2>Seus clientes agendam. Você só confirma.</h2>
        <ul>
          <li>
            <Icon name="link" />
            Um link para a bio do Instagram e do WhatsApp
          </li>
          <li>
            <Icon name="calendar" />
            Agenda do dia e da semana, sem planilha
          </li>
          <li>
            <Icon name="chat" />
            Lembrete pronto no seu WhatsApp, com um toque
          </li>
        </ul>
        <small>Feito para profissionais autônomos.</small>
      </aside>
      <main className="auth-form">
        <div className="auth-card">
          <h1>{title}</h1>
          {subtitle && <p className="lead">{subtitle}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}

/** Confirmation shown after a login link was requested. */
export function LinkSent({ children }: { children?: ReactNode }) {
  return (
    <div className="sent" role="status">
      <div className="big">
        <Icon name="mail" />
      </div>
      <h2>Confira seu e-mail</h2>
      {children}
      <ul className="steps">
        <li>
          <Icon name="mail" />
          Abra o e-mail do Confirma
        </li>
        <li>
          <Icon name="check" />
          Toque em &quot;Entrar&quot;
        </li>
        <li>
          <Icon name="calendar" />
          Pronto, sua agenda abre sozinha
        </li>
      </ul>
    </div>
  );
}
