import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CustomerPerformanceRow } from '@/shared/reporting';
import { CustomerPerformancePrint } from './customer-performance-print';

test('print includes both roles, loaded filters and rows beyond the first screen page', () => {
  const rows = Array.from(
    { length: 51 },
    (_, index): CustomerPerformanceRow => ({
      customerId: String(index),
      customerName: `Customer ${index + 1}`,
      telephone: null,
      senderPaidPsw: 10000,
      receiverPaidPsw: 5000,
      totalPaidPsw: 15000,
      paidParcels: 1,
    }),
  );
  const print = renderToStaticMarkup(
    <CustomerPerformancePrint
      companyName="Test Parcels"
      report={{
        filters: { from: '2026-12-01', to: '2026-12-07', branchName: 'Accra', role: 'all' },
        generatedAt: '2026-12-07T12:00:00.000Z',
        summary: {
          payingCustomers: 51,
          senderPaidPsw: 510000,
          receiverPaidPsw: 255000,
          totalPaidPsw: 765000,
        },
        kpis: {
          averagePerCustomerPsw: 15000,
          senderSharePct: (100 * 2) / 3,
          receiverSharePct: 100 / 3,
          repeatCustomers: 0,
          repeatCustomerRatePct: 0,
          topTenSharePct: 1000 / 51,
          previousTotalPaidPsw: 382500,
          collectionGrowthPct: 100,
          previousFrom: '2026-11-24',
          previousTo: '2026-11-30',
        },
        rows,
      }}
    />,
  );
  for (const expected of [
    'Top Customers',
    '2026-12-01 to 2026-12-07',
    'Accra',
    'All payments',
    'Both',
    'Sender paid',
    'Receiver paid',
    '150.00',
    '7,650.00',
    'Customer 51',
    'Customer payment KPIs',
    '2026-11-24 to 2026-11-30',
    '100.0%',
    // 8+ columns print landscape (docs/REPORTING_MODULE.md#export-and-print-standard).
    'A4 landscape',
    'counter(pages)',
  ])
    expect(print).toContain(expected);
});
