import type { MyDailySalesReport } from '@/shared/reporting';
import { mobileApiGet } from '@mobile/lib/api';

export function getMyDailySales(token: string, date: string) {
  return mobileApiGet<MyDailySalesReport>({
    path: '/cashiers/my-daily-sales',
    token,
    query: { date },
  });
}
