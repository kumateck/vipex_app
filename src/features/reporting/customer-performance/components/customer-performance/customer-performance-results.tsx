import type { ComponentProps } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { CustomerPerformanceReport } from '@/shared/reporting';
import {
  customerPerformanceAttributionNote,
  customerPerformanceRoleLabels,
  formatCustomerPerformanceKpis,
  formatCustomerPerformanceSummary,
} from '../../utils';
import { CustomerPerformanceTable } from './customer-performance-table';

export function CustomerPerformanceResults({
  report,
  isFetching,
  pagination,
}: {
  report: CustomerPerformanceReport;
  isFetching: boolean;
  pagination: Omit<ComponentProps<typeof CustomerPerformanceTable>, 'rows'>;
}) {
  const { filters, rows, summary, kpis } = report;
  return (
    <Card aria-busy={isFetching}>
      <CardHeader>
        <CardTitle>Customer ranking</CardTitle>
        <CardDescription>
          {filters.from} to {filters.to} · {filters.branchName} ·{' '}
          {customerPerformanceRoleLabels[filters.role]}
          <br />
          Comparison period {kpis.previousFrom} to {kpis.previousTo}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ...formatCustomerPerformanceSummary(summary),
            ...formatCustomerPerformanceKpis(kpis),
          ].map(({ label, value }) => (
            <div key={label} className="rounded-md border p-3">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {rows.length ? (
          <>
            <CustomerPerformanceTable rows={rows} {...pagination} />
            <p className="text-xs text-muted-foreground">{customerPerformanceAttributionNote}</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No payments matched these filters.</p>
        )}
      </CardContent>
    </Card>
  );
}
