import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** A titled group of form fields on a responsive grid (one column on phones). */
export function FormSection({
  title,
  description,
  columns = 2,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  columns?: 1 | 2 | 3;
  /** Buttons on the right of the section title, e.g. "Add parcel". */
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-surface-border bg-card rounded-lg border">
      <header className="flex flex-wrap items-start justify-between gap-2 border-b px-card py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{title}</h2>
          {description ? (
            <p className="text-muted-foreground mt-0.5 text-xs">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </header>
      <div
        className={cn(
          'grid gap-layout p-card',
          columns === 2 && 'md:grid-cols-2',
          columns === 3 && 'md:grid-cols-2 lg:grid-cols-3',
        )}
      >
        {children}
      </div>
    </section>
  );
}

/** Save and cancel actions, fixed to the bottom of the page while the form scrolls. */
export function FormActionBar({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="border-surface-border bg-card/95 sticky bottom-0 z-10 -mx-page flex flex-wrap items-center justify-between gap-2 border-t px-page py-3 backdrop-blur">
      <div className="text-muted-foreground min-w-0 text-xs">{note}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
