import type { Confirmation, SalesPeriod, ShiftSale, StockPeriod } from '@/shared/reporting';
import type { OperationScope } from './scope';

export function calendar(scope: OperationScope) {
  const dates: string[] = [];
  if (!scope.from) return dates;
  const cursor = new Date(scope.from);
  while (cursor < scope.until!) {
    dates.push(cursor.toISOString().slice(0, scope.monthly ? 7 : 10));
    if (scope.monthly) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

export function fillStockPeriods(scope: OperationScope, rows: StockPeriod[]) {
  if (!scope.from) return scope.waitingOnly ? rows.filter((row) => row.waiting > 0) : rows;
  const byDate = new Map(rows.map((row) => [row.period, row]));
  return calendar(scope).map((period) => byDate.get(period) ?? { period, received: 0, waiting: 0 });
}

export function salesPeriods(
  scope: OperationScope,
  shifts: ShiftSale[],
  confirmations: Confirmation[],
) {
  const periods = new Map<string, SalesPeriod>();
  for (const period of calendar(scope)) {
    periods.set(period, {
      period,
      sessions: 0,
      payments: 0,
      gross: 0,
      cash: 0,
      mtn: 0,
      telecel: 0,
      airtel: 0,
      credit: 0,
      sender: 0,
      receiver: 0,
      deliveryFee: 0,
      deliveryPrincipal: 0,
      outstanding: 0,
      confirmed: null,
      unassigned: null,
    });
  }
  const target = (date: string) => periods.get(scope.monthly ? date.slice(0, 7) : date)!;
  for (const shift of shifts) {
    const row = target(shift.period);
    for (const key of [
      'sessions',
      'payments',
      'gross',
      'cash',
      'mtn',
      'telecel',
      'airtel',
      'credit',
      'sender',
      'receiver',
      'deliveryFee',
      'deliveryPrincipal',
      'outstanding',
    ] as const) {
      row[key] += shift[key];
    }
  }
  for (const receipt of confirmations) {
    const row = target(receipt.period);
    const key = receipt.cashier === null ? 'unassigned' : 'confirmed';
    row[key] = (row[key] ?? 0) + receipt.cash + receipt.mtn + receipt.telecel + receipt.airtel;
  }
  return Array.from(periods.values());
}
