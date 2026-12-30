import type { Operation } from '@/shared/reporting';

export type View = { kind: Operation; detail: boolean; byStatus?: boolean };
export type Draft = {
  mode: 'day' | 'range' | 'month' | 'year' | 'through';
  from: string;
  to: string;
  year: string;
  month: string;
  branchId?: string;
  otherBranchId?: string;
  locationId?: string;
  cashierId?: string;
  waitingOnly: boolean;
  status?: number;
};
export type PeriodControl = {
  parcels: boolean;
  transit: boolean;
  draft: Draft;
  update: (change: Partial<Draft>) => void;
};
