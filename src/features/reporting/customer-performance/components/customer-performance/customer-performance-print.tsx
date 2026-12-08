import { PrintableReportDocument } from '@/features/reporting/components/printable-report-document';
import type { CustomerPerformanceReport } from '@/shared/reporting';
import {
  customerPerformanceAttributionNote,
  customerPerformanceHeaders,
  customerPerformanceRoleLabels,
  formatCustomerPerformanceKpis,
  formatCustomerPerformanceRow,
  formatCustomerPerformanceSummary,
} from '../../utils';

export function CustomerPerformancePrint({
  report,
  companyName,
}: {
  report: CustomerPerformanceReport;
  companyName: string;
}) {
  const { filters, generatedAt, rows, summary, kpis } = report;
  const metrics = formatCustomerPerformanceSummary(summary);
  const kpiMetrics = formatCustomerPerformanceKpis(kpis);
  return (
    <PrintableReportDocument
      companyName={companyName}
      title="Top Customers"
      paperSize="A4"
      subtitle={customerPerformanceAttributionNote}
      generatedAt={generatedAt}
      filters={[
        { label: 'Payment dates (Ghana)', value: `${filters.from} to ${filters.to}` },
        { label: 'Payment branch', value: filters.branchName },
        { label: 'Payment role', value: customerPerformanceRoleLabels[filters.role] },
        { label: 'Comparison period', value: `${kpis.previousFrom} to ${kpis.previousTo}` },
      ]}
      sections={[
        {
          heading: 'Customer payment KPIs',
          headers: kpiMetrics.map(({ label }) => label),
          rows: [kpiMetrics.map(({ value }) => value)],
        },
        {
          heading: 'Summary',
          headers: metrics.map(({ label }) => label),
          rows: [metrics.map(({ value }) => value)],
        },
        {
          heading: 'Customer ranking',
          headers: customerPerformanceHeaders,
          rows: rows.map((row, index) => formatCustomerPerformanceRow(row, index + 1)),
        },
      ]}
    />
  );
}
