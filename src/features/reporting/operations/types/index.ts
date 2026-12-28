import type { Operation } from '@/shared/reporting';

export type View = { kind: Operation; detail: boolean };
export type Draft = {
  mode: 'day' | 'range' | 'month' | 'year' | 'through';
  from: string;
  to: string;
  year: string;
  month: string;
  branchId?: string;
  departmentId?: string;
  locationId?: string;
  officeId?: string;
  cashierId?: string;
  waitingOnly: boolean;
};
export type PeriodControl = {
  stock: boolean;
  draft: Draft;
  update: (change: Partial<Draft>) => void;
};
