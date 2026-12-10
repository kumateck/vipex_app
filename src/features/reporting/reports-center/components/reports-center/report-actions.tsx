import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { ReportResult } from '../../types/reports-center.types';
import { downloadCsv } from '../../utils/report-csv';

/** Header actions: Export CSV (last section, as before), Print, and the hub's accounting link. */
export function ReportActions({
  report,
  loaded,
  showAccountingLink,
  onPrint,
}: {
  report: ReportResult;
  loaded: boolean;
  showAccountingLink: boolean;
  onPrint: () => void;
}) {
  const csvSection = report.sections.at(-1) ?? report.sections[0];
  return (
    <>
      {showAccountingLink ? (
        <Button asChild variant="outline">
          <Link to="/accounting/reports">Open accounting reports</Link>
        </Button>
      ) : null}
      <Button
        variant="outline"
        disabled={!loaded || !csvSection || csvSection.rows.length === 0}
        onClick={() => {
          if (csvSection) downloadCsv(report.csvFilename, csvSection);
        }}
      >
        Export CSV
      </Button>
      <Button
        variant="outline"
        disabled={!loaded || !report.sections.some((section) => section.rows.length > 0)}
        onClick={onPrint}
      >
        Print
      </Button>
    </>
  );
}
