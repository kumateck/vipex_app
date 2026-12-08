import { expect, test } from 'bun:test';
import type { CustomerPerformanceRow } from '@/shared/reporting';
import { summarizeCustomerPayments } from './payment-kpis';

const comparison = { previousFrom: '2026-11-01', previousTo: '2026-11-30' };

test('calculates KPI denominators and top-ten share from the payment ranking', () => {
  const rows = Array.from(
    { length: 11 },
    (_, index): CustomerPerformanceRow => ({
      customerId: String(index),
      customerName: `Customer ${index}`,
      telephone: null,
      senderPaidPsw: 750,
      receiverPaidPsw: 250,
      totalPaidPsw: 1000,
      paidParcels: index < 3 ? 2 : 1,
    }),
  );
  const { kpis } = summarizeCustomerPayments(rows, 5500, comparison);
  expect(kpis.averagePerCustomerPsw).toBe(1000);
  expect(kpis.senderSharePct).toBe(75);
  expect(kpis.receiverSharePct).toBe(25);
  expect(kpis.repeatCustomers).toBe(3);
  expect(kpis.repeatCustomerRatePct).toBeCloseTo(27.27);
  expect(kpis.topTenSharePct).toBeCloseTo(90.91);
  expect(kpis.collectionGrowthPct).toBe(100);
});

test('leaves undefined ratios blank and preserves a full decline from a nonzero previous period', () => {
  expect(summarizeCustomerPayments([], 0, comparison).kpis).toMatchObject({
    averagePerCustomerPsw: null,
    repeatCustomerRatePct: null,
    collectionGrowthPct: null,
    topTenSharePct: null,
  });
  expect(summarizeCustomerPayments([], 100, comparison).kpis.collectionGrowthPct).toBe(-100);
});
