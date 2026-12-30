import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import type { AuthUser } from '@/server/plugins/auth';
import {
  canSelectDailyCashierSalesCashier,
  type Operation,
  type OperationOptions,
} from '@/shared/reporting';
import { resolveCatalogScope } from '../report-catalog/scope';
import { branchIs } from '../report-catalog/sql';
import { listDailyCashierSalesOptionsRepo } from '../repository';

export async function operationOptions(user: AuthUser, kind: Operation): Promise<OperationOptions> {
  const scope = resolveCatalogScope(user, {}, { dated: false });
  if (kind === 'in-transit-in' || kind === 'in-transit-out') {
    const places = await listDailyCashierSalesOptionsRepo({ ...scope, branchId: null });
    const locations =
      kind === 'in-transit-in' && scope.branchId
        ? places.locations.filter((row) => row.branchId === scope.branchId)
        : places.locations;
    return { branches: places.branches, locations, departments: [], cashiers: [], offices: [] };
  }
  const stock = kind === 'branch-stock';
  const self = !stock && !canSelectDailyCashierSalesCashier(user);
  const [places, departments, cashiers, offices] = await Promise.all([
    listDailyCashierSalesOptionsRepo(scope),
    self
      ? []
      : db.execute<OperationOptions['departments'][number]>(sql`
      SELECT id, name FROM departments WHERE company_id = ${scope.companyId} ORDER BY name, id`),
    stock || self
      ? []
      : db.execute<OperationOptions['cashiers'][number]>(sql`
      SELECT DISTINCT u.id, u.fullname AS name, s.branch_id AS "branchId",
        u.location_id AS "locationId", e.department_id AS "departmentId"
      FROM cashier_sessions_enhanced s JOIN users u ON u.id = s.cashier_id
      LEFT JOIN employees e ON e.id = u.employee_id AND e.company_id = u.company_id
      WHERE u.company_id = ${scope.companyId} ${branchIs(sql`s.branch_id`, scope)}
      ORDER BY name, u.id`),
    !stock
      ? []
      : db.execute<OperationOptions['offices'][number]>(sql`
      SELECT o.id, o.name, o.location_id AS "locationId"
      FROM receiving_offices o JOIN locations l ON l.id = o.location_id
      JOIN branches b ON b.id = l.branch_id
      WHERE b.company_id = ${scope.companyId} AND NOT b.is_deleted AND NOT l.is_deleted
        ${branchIs(sql`b.id`, scope)} ORDER BY o.name, o.id`),
  ]);
  return { ...places, departments, cashiers, offices };
}
