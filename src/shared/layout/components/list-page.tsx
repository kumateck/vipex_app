import type { ReactNode } from 'react';
import { PageError } from './page-error';
import { PageHeader, type PageHeaderProps } from './page-header';
import { PageShell } from './page-shell';

export interface ListPageProps extends PageHeaderProps {
  /** The table (`ServerDataTable` / `ClientDataTable`), with its FilterBar in the `toolbar` prop. */
  children: ReactNode;
  /** Optional content between the header and the table, such as status tabs or KPI cards. */
  aboveTable?: ReactNode;
  /** A failure that stops the whole page (not a table refetch, which the table shows itself). */
  error?: unknown;
  onRetry?: () => void;
}

/** List page: header with the primary action, optional tabs or KPIs, then the table. */
export function ListPage({ children, aboveTable, error, onRetry, ...header }: ListPageProps) {
  return (
    <PageShell>
      <PageHeader {...header} />
      {error ? <PageError error={error} onRetry={onRetry} /> : null}
      {aboveTable}
      {children}
    </PageShell>
  );
}
