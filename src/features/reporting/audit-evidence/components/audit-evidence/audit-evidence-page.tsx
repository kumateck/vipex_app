import { useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { PAGE_STYLES } from '@/features/printing/constants/page-styles';
import { useRoutedDocumentPrint } from '@/features/printing/hooks/use-routed-document-print';
import { ReportPage } from '@/shared/layout';
import { PrintableReportDocument } from '../../../components/printable-report-document';
import { useAuditEvidence } from '../../hooks/use-audit-evidence';
import { auditSection, auditTotals } from '../../utils/audit-evidence-format';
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
  const rows = result.data?.data;
  const summary = useMemo(() => auditTotals(result.data?.totals), [result.data?.totals]);
  const section = useMemo(
    () => auditSection(appliedDefinition?.label ?? 'Records', rows ?? []),
    [appliedDefinition?.label, rows],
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
      <AuditEvidenceTable state={state} />
      {applied && appliedDefinition ? (
        <div aria-hidden="true" className="absolute top-0 -left-[10000px] w-[8.5in]">
          <PrintableReportDocument
            ref={printRef}
            paperSize="A4"
            companyName={state.companyName}
            title={`Audit evidence: ${appliedDefinition.label}`}
            subtitle={
              appliedDefinition.paged
                ? 'Printed page of the register. Export CSV for every row.'
                : null
            }
            generatedAt={result.data?.generatedAt ?? new Date().toISOString()}
            generatedBy={state.generatedBy}
            filters={[
              { label: 'Period', value: `${applied.from} to ${applied.to}` },
              {
                label: 'Branch',
                value: applied.branchId
                  ? (state.branches.find((branch) => branch.id === applied.branchId)?.name ??
                    applied.branchId)
                  : 'All branches in scope',
              },
              ...(appliedDefinition.flag && applied.flag
                ? [{ label: 'Filter', value: appliedDefinition.flag.label }]
                : []),
            ]}
            summary={summary}
            sections={[section]}
          />
        </div>
      ) : null}
    </ReportPage>
  );
}
