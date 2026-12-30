import type { AuthUser } from '@/server/plugins/auth';
import { BadRequest } from '@/server/utils/http-error';
import {
  canSelectDailyCashierSalesCashier,
  type OperationQuery,
  type Operation,
} from '@/shared/reporting';
import { resolveCatalogScope } from '../report-catalog/scope';

export function operationScope(user: AuthUser, kind: Operation, query: OperationQuery) {
  const parcels = kind !== 'shift-sales';
  const byStatus =
    kind === 'branch-stock' && (query.byStatus === true || query.status !== undefined);
  const cutoff = parcels && !query.from;
  const scope = resolveCatalogScope(
    user,
    { ...query, from: cutoff ? query.to : query.from },
    { dated: true },
  );
  if (
    query.monthly &&
    !cutoff &&
    (!query.from?.endsWith('-01-01') || query.to !== query.from.slice(0, 4) + '-12-31')
  )
    throw BadRequest('Select a full calendar year');
  const self = !parcels && !canSelectDailyCashierSalesCashier(user);
  return {
    ...scope,
    originId: kind === 'in-transit-out' ? scope.branchId : (query.otherBranchId ?? null),
    destinationId: kind === 'in-transit-in' ? scope.branchId : (query.otherBranchId ?? null),
    from: cutoff ? null : scope.from,
    monthly: cutoff || Boolean(query.monthly),
    locationId: query.locationId ?? null,
    cashierId: self ? user.sub : (query.cashierId ?? null),
    officeId: query.officeId ?? null,
    byStatus,
    status: byStatus ? query.status : undefined,
    waitingOnly: (cutoff && !byStatus) || Boolean(query.waitingOnly),
    page: query.page,
  };
}

export type OperationScope = ReturnType<typeof operationScope>;
export const PAGE_SIZE = 1000;
