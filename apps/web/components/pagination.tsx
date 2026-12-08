import Link from 'next/link';
import { Icon } from './icons';
import { pageWindow } from '@/lib/pagination';

export function Pagination({
  page,
  total,
  count,
  pageSize,
  href,
}: {
  page: number;
  total: number;
  count: number;
  pageSize: number;
  href: (page: number) => string;
}) {
  const from = count === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, count);
  return (
    <nav className="pager" aria-label="Paginação">
      <span className="info">
        {from} a {to} de {count}
      </span>
      <div className="pages">
        {page > 1 ? (
          <Link href={href(page - 1)} aria-label="Página anterior">
            <Icon name="left" />
          </Link>
        ) : (
          <span className="off" aria-hidden="true">
            <Icon name="left" />
          </span>
        )}
        {pageWindow(page, total).map((p, i) =>
          p === null ? (
            <span key={`g${i}`} className="gap">
              …
            </span>
          ) : (
            <Link
              key={p}
              href={href(p)}
              aria-current={p === page ? 'page' : undefined}
              aria-label={`Página ${p}`}
            >
              {p}
            </Link>
          ),
        )}
        {page < total ? (
          <Link href={href(page + 1)} aria-label="Próxima página">
            <Icon name="right" />
          </Link>
        ) : (
          <span className="off" aria-hidden="true">
            <Icon name="right" />
          </span>
        )}
      </div>
    </nav>
  );
}
