import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { runOnHeavyReadPool } from '@/db/request-scope';
import { findCompanyModuleRepo } from '@/server/features/company-modules/repository';
import type { AuthUser } from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import type {
  Confirmation,
  Operation,
  OperationQuery,
  OperationsResult,
  ShiftSale,
  StockItem,
  StockPeriod,
} from '@/shared/reporting';
import { CATALOG_STATEMENT_TIMEOUT } from '../report-catalog/run';
import { fillStockPeriods, salesPeriods } from './periods';
import { accountsReceipts, shiftSales } from './sales';
import { operationScope, PAGE_SIZE } from './scope';
import { stockItems, stockPeriods } from './stock';

export async function loadOperations(
  user: AuthUser,
  kind: Operation,
  query: OperationQuery,
): Promise<OperationsResult> {
  const scope = operationScope(user, kind, query);
  const meta = { generatedAt: scope.now.toISOString(), pageSize: PAGE_SIZE };
  const accountsEnabled =
    kind === 'shift-sales' &&
    !!user.permissions?.includes(PermissionKeys.CanReadAccounting) &&
    !!(await findCompanyModuleRepo(scope.companyId, 'accounting'))?.isEnabled;
  return runOnHeavyReadPool(() =>
    db.transaction(
      async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout', ${CATALOG_STATEMENT_TIMEOUT}, true)`,
        );
        if (kind === 'branch-stock') {
          const rows = await tx.execute<StockPeriod>(stockPeriods(scope));
          const items = scope.page ? await tx.execute<StockItem>(stockItems(scope)) : [];
          return { ...meta, kind, periods: fillStockPeriods(scope, rows), items };
        }
        const shifts = await tx.execute<ShiftSale>(shiftSales(scope));
        const receipts = accountsEnabled
          ? await tx.execute<Confirmation>(accountsReceipts(scope))
          : [];
        const start = ((scope.page ?? 1) - 1) * PAGE_SIZE;
        return {
          ...meta,
          kind,
          periods: salesPeriods(scope, shifts, receipts),
          accountsEnabled,
          shifts: scope.page ? shifts.slice(start, start + PAGE_SIZE) : [],
          confirmations: scope.page ? receipts.slice(start, start + PAGE_SIZE) : [],
          confirmationCount: receipts.length,
        };
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    ),
  );
}
