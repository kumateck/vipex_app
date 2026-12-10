import type { StatusTone } from '@/shared/layout';

type Status = { label: string; tone: StatusTone };

/** Pesewas as Ghana cedis, as the pages always showed them. */
export function formatMoneyPsw(amountPsw: number) {
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountPsw / 100);
}

export const SESSION_STATUS: Record<number, Status> = {
  0: { label: 'Draft', tone: 'warning' },
  1: { label: 'Confirmed', tone: 'info' },
  2: { label: 'Posted', tone: 'success' },
};

export const SETTLEMENT_STATUS: Record<number, Status> = {
  0: { label: 'Pending', tone: 'warning' },
  1: { label: 'Approved', tone: 'success' },
  2: { label: 'Rejected', tone: 'danger' },
};

/** Unknown codes show as "Status N", as before. */
export function statusOf(map: Record<number, Status>, status: number): Status {
  return map[status] ?? { label: `Status ${status}`, tone: 'neutral' };
}

/** Counted minus expected: overage positive, shortage negative. */
export function sessionVariancePsw(row: { overagePsw: number; shortagePsw: number }) {
  return row.overagePsw - row.shortagePsw;
}
