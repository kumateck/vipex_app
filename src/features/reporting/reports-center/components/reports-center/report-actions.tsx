import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { ReportResult } from '../../types/reports-center.types';
import { downloadReportCsv, type ReportCsvContext } from '../../utils/report-csv';

/** Header actions: Export CSV (whole report), Print, and the hub's accounting link. */
export function ReportActions({
  report,
  loaded,
  showAccountingLink,
  context,
  onPrint,
}: {
  report: ReportResult;
  loaded: boolean;
  showAccountingLink: boolean;
  context: ReportCsvContext;
  onPrint: () => void;
}) {
  const hasRows = report.sections.some((section) => section.rows.length > 0);
  return (
    <>
      {showAccountingLink ? (
        <Button asChild variant="outline">
          <Link to="/accounting/reports">Open accounting reports</Link>
        </Button>
      ) : null}
      <Button
        variant="outline"
        disabled={!loaded || report.loading || !hasRows}
        onClick={() => downloadReportCsv(report, context)}
      >
        Export CSV
      </Button>
      <Button variant="outline" disabled={!loaded || report.loading || !hasRows} onClick={onPrint}>
        Print
      </Button>
    </>
  );
}
