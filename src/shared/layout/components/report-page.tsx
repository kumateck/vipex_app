import type { ReactNode } from 'react';
import { FileSearch } from 'lucide-react';
import { PageError } from './page-error';
import { PageHeader, type PageHeaderProps } from './page-header';
import { PageShell } from './page-shell';
import { SummaryStrip, type SummaryItem } from './summary-strip';

export interface ReportPageProps extends PageHeaderProps {
  /** Report parameters with a Run button (a `FilterBar` or a small form). */
  filters: ReactNode;
  /** A single shared table can use the height below the report parameters. */
  fill?: boolean;
  /** False until the report has been run once; shows a prompt instead of an empty table. */
  hasRun: boolean;
  summary?: readonly SummaryItem[];
  error?: unknown;
  onRetry?: () => void;
  /** The result table. Export and Print belong in the header `actions`. */
  children: ReactNode;
}

/** Report page: parameters, then key figures and the result table. */
export function ReportPage({
  filters,
  fill,
  hasRun,
  summary,
  error,
  onRetry,
  children,
  ...header
}: ReportPageProps) {
  let body: ReactNode;
  if (error) body = <PageError error={error} onRetry={onRetry} />;
  else if (!hasRun) {
    body = (
      <div
        role="status"
        className="text-muted-foreground flex flex-col items-center gap-2 py-12 text-center"
      >
        <FileSearch aria-hidden="true" className="size-6" />
        <p className="text-sm">Choose the parameters and run the report.</p>
      </div>
    );
  } else {
    body = (
      <>
        {summary ? <SummaryStrip items={summary} /> : null}
        {children}
      </>
    );
  }
  return (
    <PageShell fill={fill}>
      <PageHeader {...header} />
      <div className="border-surface-border bg-card rounded-lg border p-card">{filters}</div>
      {body}
    </PageShell>
  );
}
