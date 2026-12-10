import { Button } from '@/components/ui/button';
import { ReportFiltersDialog } from '@/features/reporting/components/report-filters-dialog';
import { ReportPrintPreviewDialog } from '@/features/reporting/components/report-print-preview-dialog';
import { useCustomerPerformance } from '../../hooks';
import { CustomerPerformanceFilters } from './customer-performance-filters';
import { CustomerPerformancePrint } from './customer-performance-print';
import { CustomerPerformanceResults } from './customer-performance-results';

export function CustomerPerformancePage() {
  const performance = useCustomerPerformance();
  const { report, isError, isFetching, printReport } = performance;

  return (
    <div className="w-full space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Top Customers</h1>
          <p className="text-sm text-muted-foreground">
            Customers ranked by collected parcel payments.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReportFiltersDialog
            hasReport={Boolean(report)}
            loading={isFetching}
            valid={performance.validDates}
            onApply={performance.load}
          >
            <CustomerPerformanceFilters
              dates={performance.dates}
              onDatesChange={performance.setDates}
              branchName={performance.user?.branch?.name ?? 'My branch'}
              branches={performance.isHeadOffice ? performance.branches : undefined}
              branchId={performance.branchId}
              onBranchChange={performance.setBranchId}
              role={performance.role}
              onRoleChange={performance.setRole}
            />
            {performance.branchesFailed ? (
              <p role="alert" className="text-sm text-destructive">
                The branch list could not be loaded. You can still run the report for all branches.
              </p>
            ) : null}
          </ReportFiltersDialog>
          <Button
            variant="outline"
            onClick={performance.openPrintPreview}
            disabled={!report || isFetching}
          >
            Print preview
          </Button>
        </div>
      </div>
      <div className="max-w-full">
        <div className="pb-6">
          <div className="space-y-4">
            {isError ? (
              <p role="alert" className="text-sm text-destructive">
                Could not load the report. Check the filters and try again.
              </p>
            ) : null}
            {report ? (
              <CustomerPerformanceResults
                report={report}
                isFetching={isFetching}
                pagination={performance.pagination}
              />
            ) : null}
          </div>
        </div>
      </div>
      {printReport ? (
        <ReportPrintPreviewDialog title="Top Customers" onClose={performance.closePrintPreview}>
          <CustomerPerformancePrint
            report={printReport}
            companyName={performance.user?.company?.name ?? 'Company'}
          />
        </ReportPrintPreviewDialog>
      ) : null}
    </div>
  );
}
