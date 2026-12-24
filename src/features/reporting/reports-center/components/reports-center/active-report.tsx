import { useMemo } from 'react';
import { reportText } from '@/shared/reporting/report-text';
import { useAuthStore } from '@/stores/auth-store';
import { ReportPage } from '@/shared/layout';
import { PrintableReportDocument } from '../../../components/printable-report-document';
import { reportHook } from '../../hooks/reports/report-registry';
import { useReportPrint } from '../../hooks/use-report-print';
import type { ReportsCenterState } from '../../hooks/use-reports-center';
import { formatDateTime } from '../../utils/report-format';
import { reportLabel } from '../../utils/report-meta';
import { ReportActions } from './report-actions';
import { ReportParameters } from './report-parameters';
import { ReportSectionTable } from './report-section-table';

/**
 * The open report on the report template. Mounted with `key={activeReport}`, so the report hook
 * chosen from the registry stays the same for the life of this component.
 */
export function ActiveReport({
  state,
  standalone,
}: {
  state: ReportsCenterState;
  standalone: boolean;
}) {
  const { filters, options, access, availableReports } = state;
  const useReport = reportHook(filters.activeReport);
  const result = useReport({ applied: filters.applied, draft: filters.draft, access, options });
  // Use the same cleaned descriptions in the table, CSV and printout.
  const sections = useMemo(
    () =>
      result.sections.map((section) => ({
        ...section,
        rows: section.rows.map((row) =>
          row.map((cell) =>
            typeof cell === 'string' && cell.length >= 24 ? reportText(cell) : cell,
          ),
        ),
      })),
    [result.sections],
  );
  const report = { ...result, sections };
  const { printRef, print } = useReportPrint(filters.activeReport);
  const companyName = useAuthStore((s) => s.user?.company?.name) ?? 'Company';
  const generatedBy = useAuthStore((s) => s.user?.fullname) ?? null;
  const loaded = filters.applied !== null;

  return (
    <ReportPage
      title={standalone ? reportLabel(filters.activeReport) : 'Reports Center'}
      description={
        standalone
          ? report.description
          : 'Operational, HR, payroll, customer, and parcel reports with print-ready output.'
      }
      actions={
        <ReportActions
          report={report}
          loaded={loaded}
          showAccountingLink={!standalone}
          context={{ companyName, generatedBy }}
          onPrint={() => void print()}
        />
      }
      filters={
        <ReportParameters
          filters={filters}
          options={state.filterOptions}
          reports={standalone ? undefined : availableReports}
          description={standalone ? undefined : report.description}
          loading={report.loading}
        />
      }
      hasRun={loaded}
      error={report.error}
      onRetry={report.refetch}
      summary={report.summary}
    >
      {report.generatedAt ? (
        <p className="text-muted-foreground text-xs">
          Generated {formatDateTime(report.generatedAt)}
        </p>
      ) : null}
      {report.sections.map((section) => (
        <ReportSectionTable
          key={section.heading}
          section={section}
          tableId={`report-${filters.activeReport}-${section.heading.toLowerCase().replaceAll(/\s+/g, '-')}`}
          loading={report.loading}
          emptyMessage={report.emptyMessage}
        />
      ))}
      <div aria-hidden="true" className="absolute top-0 -left-[10000px] w-[8.5in]">
        <PrintableReportDocument
          ref={printRef}
          companyName={companyName}
          title={report.title}
          subtitle={report.description}
          generatedAt={report.generatedAt ?? new Date().toISOString()}
          generatedBy={generatedBy}
          filters={report.filters}
          summary={report.summary}
          sections={report.sections}
        />
      </div>
    </ReportPage>
  );
}
