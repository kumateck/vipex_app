import type { AuthUser } from '@/server/plugins/auth';
import { BadRequest } from '@/server/utils/http-error';
import {
  canSelectDailyCashierSalesCashier,
  type OperationQuery,
  type Operation,
} from '@/shared/reporting';
import { resolveCatalogScope } from '../report-catalog/scope';

export function operationScope(user: AuthUser, kind: Operation, query: OperationQuery) {
  const stock = kind === 'branch-stock';
  const cutoff = stock && !query.from;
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
  const self = !stock && !canSelectDailyCashierSalesCashier(user);
  return {
    ...scope,
    from: cutoff ? null : scope.from,
    monthly: cutoff || Boolean(query.monthly),
    locationId: query.locationId ?? null,
    cashierId: self ? user.sub : (query.cashierId ?? null),
    officeId: query.officeId ?? null,
    waitingOnly: cutoff || Boolean(query.waitingOnly),
    page: query.page,
  };
}

export type OperationScope = ReturnType<typeof operationScope>;
export const PAGE_SIZE = 1000;
