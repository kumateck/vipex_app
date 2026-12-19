import type { AuthUser } from '@/server/plugins/auth';
import { BadRequest, Forbidden } from '@/server/utils/http-error';
import { canViewMyDailySales } from '@/shared/reporting';

export function myDailySalesScope(user: AuthUser, date: string) {
  if (!user.sub || !user.companyId || !user.branchId || !canViewMyDailySales(user)) {
    throw Forbidden('Cashier access and a company and branch are required');
  }

  const start = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || start.toISOString().slice(0, 10) !== date) {
    throw BadRequest('Choose a valid transaction date');
  }
  const until = new Date(start);
  until.setUTCDate(until.getUTCDate() + 1);
  return { cashierId: user.sub, companyId: user.companyId, branchId: user.branchId, start, until };
}
