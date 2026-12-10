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
  /**
   * The table fills the height under the header: its header row and paging footer stay in view
   * while rows scroll. Default on; turn off for a list page that stacks several tables.
   */
  fill?: boolean;
}

/** List page: header with the primary action, optional tabs or KPIs, then the table. */
export function ListPage({
  children,
  aboveTable,
  error,
  onRetry,
  fill = true,
  ...header
}: ListPageProps) {
  return (
    <PageShell fill={fill}>
      <PageHeader {...header} />
      {error ? <PageError error={error} onRetry={onRetry} /> : null}
      {aboveTable}
      {children}
    </PageShell>
  );
}
