import { expect, test } from 'bun:test';
import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { withA4Letterhead } from '@/shared/printing/a4-letterhead';
import { auditEvidenceReport } from '../../utils/audit-evidence-reports';
import { AuditEvidencePrint } from './audit-evidence-print';

test('A4 lifecycle print uses one letterhead, grouped columns and the current register range', () => {
  const report = auditEvidenceReport('parcel-lifecycle');
  const query = { report: report.key, from: '2026-12-01', to: '2026-12-13', page: 2, pageSize: 50 };
  const markup = renderToStaticMarkup(
    <AuditEvidencePrint
      printRef={createRef()}
      report={report}
      query={query}
      data={{
        period: query,
        generatedAt: '2026-12-13T12:00:00Z',
        meta: { page: 2, pageSize: 50, totalRecords: 51 },
        data: [
          {
            parcelId: 'internal',
            bookingCode: 'BK-123',
            sourceBranchName: 'Accra',
            receivedByName: 'Ama Mensah',
            receivedByUserId: 'internal',
          },
        ],
      }}
      generatedBy="Staff"
      branch="Accra"
      summary={[]}
    />,
  );
  const html = withA4Letterhead(markup);
  expect(html.match(/<img /g)).toHaveLength(1);
  expect(html).toContain('Rows 51–51 of 51');
  expect(html).toContain('A4 landscape');
  expect(html).toContain('Ama Mensah');
  expect(html).toContain('BK-123');
  expect(html).not.toContain('internal');
  expect(html.match(/<th>/g)).toHaveLength(8);
});
