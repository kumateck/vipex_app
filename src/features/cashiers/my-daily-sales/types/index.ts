import type { DailySale, dailySaleDetails } from '@/shared/reporting';

export type SaleRow = DailySale &
  ReturnType<typeof dailySaleDetails> & {
    amount: string;
  };
