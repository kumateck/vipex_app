import { BranchType } from '@/db/schemas/enums';
import { BadRequest, Forbidden } from '@/server/utils/http-error';
import type { CustomerPerformanceQuery } from '@/shared/reporting';

type ReportUser = {
  companyId?: string | null;
  branchId?: string | null;
  branchType?: number | null;
};

export const dayMs = 86_400_000;

function parseDay(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value ||
    date.getUTCFullYear() === 0
  ) {
    throw BadRequest('Choose valid payment dates');
  }
  return date.getTime();
}

export function resolveCustomerPerformanceBranch(user: ReportUser, requestedBranchId?: string) {
  if (!user.companyId) throw Forbidden('Authenticated user company context is missing');
  if (user.branchType === BranchType.HEADOFFICE) {
    return { companyId: user.companyId, branchId: requestedBranchId };
  }
  if (!user.branchId) throw Forbidden('Authenticated user branch context is missing');
  return { companyId: user.companyId, branchId: user.branchId };
}

export function resolveCustomerPerformanceScope(user: ReportUser, query: CustomerPerformanceQuery) {
  const branch = resolveCustomerPerformanceBranch(user, query.branchId);
  const from = parseDay(query.from);
  const to = parseDay(query.to);
  if (to < from || to - from >= 366 * dayMs) {
    throw BadRequest('Choose a payment date range of 1 to 366 days');
  }
  return {
    ...branch,
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    previousFrom: new Date(from - (to - from + dayMs)).toISOString(),
    previousTo: new Date(from - dayMs).toISOString(),
    role: query.role,
  };
}

export type CustomerPerformanceScope = ReturnType<typeof resolveCustomerPerformanceScope>;
