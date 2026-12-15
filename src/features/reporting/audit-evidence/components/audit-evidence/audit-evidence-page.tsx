import { useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { PAGE_STYLES } from '@/features/printing/constants/page-styles';
import { useRoutedDocumentPrint } from '@/features/printing/hooks/use-routed-document-print';
import { ReportPage } from '@/shared/layout';
import { AuditEvidencePrint } from './audit-evidence-print';
import { useAuditEvidence } from '../../hooks/use-audit-evidence';
import { auditTotals } from '../../utils/audit-evidence-format';
import { AuditEvidenceFilters } from './audit-evidence-filters';
import { AuditEvidenceTable } from './audit-evidence-table';

/** External audit evidence: the ten audit registers on one report page (docs/AUDIT_EVIDENCE.md). */
export function AuditEvidencePage() {
  const state = useAuditEvidence();
  const { applied, appliedDefinition, result } = state;
  const printRef = useRef<HTMLDivElement>(null);
  const print = useRoutedDocumentPrint({
    contentRef: printRef,
    documentTitle: `audit-${applied?.report ?? 'evidence'}`,
    layout: 'report-a4',
    pageStyle: PAGE_STYLES['report-a4'],
  });
  const rows = result.currentData?.data;
  const summary = useMemo(
    () => auditTotals(result.currentData?.totals),
    [result.currentData?.totals],
  );
  const hasRows = Boolean(rows?.length);

  if (state.reports.length === 0) {
    return (
      <ReportPage title="External Audit Evidence" filters={null} hasRun={false}>
        <p className="text-muted-foreground text-sm">
          You do not have an audit evidence permission. Ask an administrator for the evidence areas
          you need to review.
        </p>
      </ReportPage>
    );
  }

  return (
    <ReportPage
      fill
      title="External Audit Evidence"
      description="Period registers and control totals for auditors, traced back to source records."
      actions={
        <>
          <Button
            variant="outline"
            disabled={!hasRows || state.exporting}
            onClick={() => void state.downloadCsv()}
          >
            {state.exporting ? 'Exporting…' : 'Export CSV'}
          </Button>
          <Button variant="outline" disabled={!hasRows} onClick={() => void print()}>
            Print
          </Button>
        </>
      }
      filters={<AuditEvidenceFilters state={state} />}
      hasRun={applied !== null}
      error={result.error}
      onRetry={() => void result.refetch()}
      summary={summary}
    >
      <AuditEvidenceTable key={applied?.report} state={state} />
      {applied && appliedDefinition && result.currentData && hasRows ? (
        <div className="hidden">
          <AuditEvidencePrint
            printRef={printRef}
            report={appliedDefinition}
            query={applied}
            data={result.currentData}
            branch={state.appliedBranchName}
            generatedBy={state.generatedBy}
            summary={summary}
          />
        </div>
      ) : null}
    </ReportPage>
  );
}
