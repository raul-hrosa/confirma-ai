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
      <div className="logo-top">
        <Logo />
      </div>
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
