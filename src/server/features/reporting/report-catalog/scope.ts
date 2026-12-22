import { BranchType } from '@/db/schemas/enums';
import { BadRequest, Forbidden } from '@/server/utils/http-error';
import type { CatalogQuery, CatalogReportDefinition, CatalogScope } from './types';

const DAY = 86_400_000;
export const MAX_RANGE_DAYS = 366;

function parseDay(value: string | undefined, name: string) {
  if (!value) throw BadRequest(`Choose a ${name} date`);
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    throw BadRequest(`Invalid ${name} date`);
  return date;
}

interface ScopeUser {
  companyId?: string | null;
  branchId?: string | null;
  branchType?: number | null;
}

/**
 * Checks the request against the report's rules. Users outside head office only ever see their
 * own branch, whatever branch they ask for.
 */
export function resolveCatalogScope(
  user: ScopeUser,
  query: CatalogQuery,
  report: Pick<CatalogReportDefinition, 'dated' | 'required'>,
  now = new Date(),
): CatalogScope {
  if (!user.companyId) throw Forbidden('Authenticated user company context is missing');
  const isHeadOffice = user.branchType === BranchType.HEADOFFICE;
  if (!isHeadOffice && !user.branchId)
    throw Forbidden('Authenticated user branch context is missing');
  for (const name of report.required ?? []) {
    if (!query[name]) throw BadRequest(`${name} is required for this report`);
  }
  let from: Date | null = null;
  let until: Date | null = null;
  if (report.dated) {
    from = parseDay(query.from, 'start');
    const to = parseDay(query.to, 'end');
    const days = (to.getTime() - from.getTime()) / DAY + 1;
    if (days < 1 || days > MAX_RANGE_DAYS)
      throw BadRequest(`Choose a date range of 1 to ${MAX_RANGE_DAYS} days`);
    until = new Date(to.getTime() + DAY);
  }
  return {
    companyId: user.companyId,
    branchId: isHeadOffice ? (query.branchId ?? null) : user.branchId!,
    departmentId: query.departmentId ?? null,
    employeeId: query.employeeId ?? null,
    customerId: query.customerId ?? null,
    payrollCycleId: query.payrollCycleId ?? null,
    deliveryStatus: query.deliveryStatus ?? null,
    feeCharge: query.feeCharge ?? null,
    from,
    until,
    now,
  };
}
