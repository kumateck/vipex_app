import { BadRequest } from '@/server/utils/http-error';
import type { CustomerPerformanceQuery, CustomerPerformanceReport } from '@/shared/reporting';
import { getCustomerPerformancePayments, listCustomerPerformanceBranches } from './repository';
import { summarizeCustomerPayments } from './payment-kpis';
import { resolveCustomerPerformanceBranch, resolveCustomerPerformanceScope } from './scope';

type ReportUser = Parameters<typeof resolveCustomerPerformanceScope>[0];

export function getCustomerPerformanceBranches(user: ReportUser) {
  const { companyId, branchId } = resolveCustomerPerformanceBranch(user);
  return listCustomerPerformanceBranches(companyId, branchId);
}

export async function getCustomerPerformanceReport(
  user: ReportUser,
  query: CustomerPerformanceQuery,
): Promise<CustomerPerformanceReport> {
  const scope = resolveCustomerPerformanceScope(user, query);
  const [{ rows, previousTotalPaidPsw }, branchOptions] = await Promise.all([
    getCustomerPerformancePayments(scope),
    scope.branchId ? listCustomerPerformanceBranches(scope.companyId, scope.branchId) : [],
  ]);
  const branch = branchOptions[0];
  if (scope.branchId && !branch) throw BadRequest('Choose a branch in your company');

  return {
    filters: { ...query, branchId: scope.branchId, branchName: branch?.name ?? 'All branches' },
    generatedAt: new Date().toISOString(),
    rows,
    ...summarizeCustomerPayments(rows, previousTotalPaidPsw, scope),
  };
}
