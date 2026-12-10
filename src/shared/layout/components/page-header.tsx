import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface PageHeaderProps {
  title: string;
  /** One line explaining what the page is for. */
  description?: ReactNode;
  /** Back link for detail and form pages, for example `{ to: '/inventory/tasks', label: 'Tasks' }`. */
  back?: { to: string; label: string };
  /** Status badge shown next to the title (detail pages). */
  status?: ReactNode;
  /** Primary and secondary actions, right-aligned. Put the primary action last. */
  actions?: ReactNode;
}

/** Page title row: optional back link, title with status, description and actions. */
export function PageHeader({ title, description, back, status, actions }: PageHeaderProps) {
  return (
    <header className="space-y-1.5">
      {back ? (
        <Link
          to={back.to}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg leading-tight font-semibold">{title}</h1>
            {status}
          </div>
          {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
        </div>
        {actions ? (
          <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
