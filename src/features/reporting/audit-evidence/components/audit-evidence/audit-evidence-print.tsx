import { memo, type RefObject } from 'react';
import { formatDateTime } from '@/lib/dates';
import { printableReportCss } from '../../../components/printable-report-layout';
import type {
  AuditEvidenceQuery,
  AuditEvidenceReportDef,
  AuditEvidenceResponse,
} from '../../types/audit-evidence.types';
import { auditCellLines } from '../../utils/audit-evidence-format';
import { auditGroups } from '../../utils/audit-evidence-groups';

interface Props {
  printRef: RefObject<HTMLDivElement | null>;
  report: AuditEvidenceReportDef;
  query: AuditEvidenceQuery;
  data: AuditEvidenceResponse;
  branch: string;
  generatedBy: string | null;
  summary: { label: string; value: string }[];
}

const css = `
  .audit-print { font: 11px/1.35 Arial, sans-serif; color: #152033; }
  .audit-print header { display: flex; justify-content: space-between; align-items: end; }
  .audit-print h1 { font: bold 18px Arial; margin: 0 0 4px; }
  .audit-print aside { text-align: right; }
  .audit-print dl { display: flex; flex-wrap: wrap; gap: 8px 14px; margin: 12px 0; }
  .audit-print dl div { flex: 1 0 auto; border-top: 1px solid #94a3b8; padding-top: 4px; }
  .audit-print dd { font-size: 14px; font-weight: bold; margin: 0; }
  .audit-print table { width: 100%; border-collapse: collapse; font: inherit; }
  .audit-print th, .audit-print td { padding: 5px; vertical-align: top; text-align: left;
    border-bottom: 1px solid #cbd5e1; overflow-wrap: anywhere; max-width: 50mm; }
  .audit-print th { background: #e8edf3; white-space: nowrap; border-top: 1px solid #94a3b8; }
  .audit-print .amount { text-align: right; font-variant-numeric: tabular-nums; }
  .audit-print td div + div { color: #475569; }
  .audit-print td:first-child div:first-child { font-weight: bold; }
  .audit-print tbody tr:nth-child(even) { background: #f7f9fb; }
`;

/** Both A4 print routes add the standard company letterhead. */
export const AuditEvidencePrint = memo(function AuditEvidencePrint({
  printRef,
  report,
  query,
  data,
  branch,
  generatedBy,
  summary,
}: Props) {
  const groups = auditGroups[report.key];
  const start = ((query.page ?? 1) - 1) * (query.pageSize ?? 0) + 1;
  const end = start + data.data.length - 1;
  const total = data.meta?.totalRecords ?? data.data.length;
  return (
    <div ref={printRef} className="audit-print">
      <style>
        {printableReportCss({ paperSize: 'A4', orientation: 'landscape', title: report.label }) +
          css}
      </style>
      <header>
        <div>
          <h1>{report.label}</h1>
          {branch} · {query.from} to {query.to}
          {query.flag && report.flag ? ` · ${report.flag.label}` : ''}
        </div>
        <aside>
          <strong>
            Rows {start}–{end} of {total.toLocaleString('en-GH')} · Totals for the full period
          </strong>
          <div>
            {formatDateTime(data.generatedAt)}
            {generatedBy ? ` · ${generatedBy}` : ''}
          </div>
        </aside>
      </header>
      <dl>
        {summary.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <table>
        <thead>
          <tr>
            {groups.map(({ header }) => (
              <th key={header} className={header.includes('GHS') ? 'amount' : undefined}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.data.map((row, index) => (
            <tr key={index}>
              {groups.map((group) => {
                const lines = auditCellLines(report.key, group, row);
                return (
                  <td
                    key={group.header}
                    className={group.header.includes('GHS') ? 'amount' : undefined}
                  >
                    {lines.length ? lines.map((line, i) => <div key={i}>{line}</div>) : '-'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
