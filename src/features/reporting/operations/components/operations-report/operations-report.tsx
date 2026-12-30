import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ReportPage } from '@/shared/layout';
import { PrintableReportDocument } from '../../../components/printable-report-document';
import { ReportActions } from '../../../reports-center/components/reports-center/report-actions';
import { ReportSectionTable } from '../../../reports-center/components/reports-center/report-section-table';
import { formatDateTime } from '../../../reports-center/utils/report-format';
import { useOperationsReport } from '../../hooks/use-operations-report';
import type { View } from '../../types';
import { Filters } from './filters';

const Trend = lazy(() => import('./trend').then((m) => ({ default: m.Trend })));

export function OperationsReport(view: View) {
  const {
    report,
    state,
    data,
    run,
    error,
    retry,
    context,
    print,
    printRef,
    pages,
    batch,
    waitingOnly,
    otherUrl,
    empty,
  } = useOperationsReport(view);
  return (
    <ReportPage
      title={report.title}
      description={report.description}
      actions={
        <>
          {!view.byStatus ? (
            <Button variant="outline" asChild>
              <Link
                to={otherUrl}
                state={{
                  viewer: state.viewer,
                  kind: view.kind,
                  draft: state.draft,
                  loaded: !!data,
                }}
              >
                {view.detail ? 'View statistics' : 'Open detailed report'}
              </Link>
            </Button>
          ) : null}
          <ReportActions
            report={report}
            context={context}
            loaded={!!data && !empty}
            showAccountingLink={false}
            onPrint={() => void print()}
          />
        </>
      }
      filters={<Filters state={state} run={run} loading={report.loading} detail={view.detail} />}
      summary={report.summary}
      hasRun={state.page > 0}
      error={error}
      onRetry={retry}
    >
      {report.loading ? <div role="status">Loading results…</div> : null}
      {data ? (
        <p className="text-muted-foreground text-xs">
          Generated {formatDateTime(data.generatedAt)}
        </p>
      ) : null}
      {empty ? (
        <p role="status" className="text-muted-foreground text-sm">
          No matching records for these filters.
        </p>
      ) : null}
      {batch ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>{batch} Print and CSV include this batch.</span>
          <Button
            variant="outline"
            disabled={state.page <= 1 || report.loading}
            onClick={() => state.setPage(state.page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={state.page >= pages || report.loading}
            onClick={() => state.setPage(state.page + 1)}
          >
            Next
          </Button>
        </div>
      ) : null}
      {data && !view.detail && !empty ? (
        <Suspense fallback={<div className="h-56" />}>
          <Trend data={data} waitingOnly={waitingOnly} />
        </Suspense>
      ) : null}
      {report.sections.map((section) => (
        <ReportSectionTable
          key={section.heading}
          section={section}
          tableId={view.kind + '-' + section.heading.toLowerCase().replaceAll(/\s+/g, '-')}
          loading={report.loading}
          emptyMessage={report.emptyMessage}
        />
      ))}
      {data ? (
        <div aria-hidden="true" className="absolute top-0 -left-[10000px] w-[8.5in]">
          <PrintableReportDocument
            ref={printRef}
            {...context}
            title={report.title}
            paperSize="A4"
            subtitle={report.description}
            generatedAt={data.generatedAt}
            filters={report.filters}
            summary={report.summary}
            sections={report.sections}
          />
        </div>
      ) : null}
    </ReportPage>
  );
}
