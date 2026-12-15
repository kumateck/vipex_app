import { describe, expect, test } from 'bun:test';
import { buildParcelAnalyticsReport } from '@/server/features/reporting/parcel-analytics/aggregation';
import { csvCell } from './format';
import { parcelAnalyticsCsv } from './export';

describe('parcel analytics CSV', () => {
  test('escapes CSV and prevents formula execution from branch names', () => {
    expect(csvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(csvCell('Branch "A"')).toBe('"Branch ""A"""');
    expect(csvCell('Accra, Central')).toBe('"Accra, Central"');
  });
  test('exports branch names for the applied route and blanks for stale selections', () => {
    const report = buildParcelAnalyticsReport(
      [],
      {
        companyId: 'company',
        from: '2026-10-01',
        to: '2026-10-02',
        basis: 'source',
        branchId: 'b1',
        sourceId: 'b1',
        destinationId: 'missing',
      },
      [{ id: 'b1', name: 'Accra' }],
      0,
    );
    const csv = parcelAnalyticsCsv(report);
    expect(csv).toContain('"Branch","Accra"');
    expect(csv).toContain('"Origin","Accra","Destination","—"');
    expect(csv).not.toContain('missing');
  });
  test('exports applied scope, all statuses and zero days without fabricated amounts', () => {
    const report = buildParcelAnalyticsReport(
      [],
      { companyId: 'company', from: '2026-10-01', to: '2026-10-02', basis: 'destination' },
      [],
      0,
    );
    const csv = parcelAnalyticsCsv(report);
    expect(csv).toContain('"Branch basis","destination"');
    expect(csv).toContain('"Created","0","0.0","0.00","0.00"');
    expect(csv).toContain('"2026-10-02","0"');
    expect(csv).not.toContain('NaN');
  });
});
