import { sql } from 'drizzle-orm';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, stamp, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

const consignmentColumns = sql`
  c.code, c.status::int AS "status", ${stamp(sql`c.consignment_date`)} AS "consignmentDate",
  src.name AS "sourceName", dst.name AS "destinationName",
  ${stamp(sql`c.closed_at`)} AS "dispatchedAt", c.closed_with_exceptions AS "closedWithExceptions"`;

const consignmentJoins = sql`
  LEFT JOIN branches src ON src.id = c.source_id
  LEFT JOIN branches dst ON dst.id = c.destination_id`;

/** Consignments in the range where the branch is at either end. */
const eitherEnd = (scope: CatalogScope) =>
  scope.branchId
    ? sql` AND (c.source_id = ${scope.branchId} OR c.destination_id = ${scope.branchId})`
    : sql``;

/** Parcel counts and charges of one consignment (parcels still on it). */
const itemTotals = sql`
  count(ci.parcel_id)::int AS "parcels",
  count(ci.arrived_at)::int AS "arrived",
  coalesce(sum(p.charge_psw), 0)::float8 AS "chargePsw"`;

const itemJoins = sql`
  LEFT JOIN consignment_items ci ON ci.consignment_id = c.id AND ci.removed_at IS NULL
  LEFT JOIN parcels p ON p.id = ci.parcel_id`;

/** Every parcel on every consignment of the range. */
function manifest(scope: CatalogScope) {
  return sql`
    SELECT ${consignmentColumns}, p.tracking_code AS "trackingCode",
      p.receiver_name_snapshot AS "receiverName", p.status::int AS "parcelStatus",
      p.charge_psw::float8 AS "chargePsw", ${stamp(sql`ci.added_at`)} AS "loadedAt",
      ${stamp(sql`ci.arrived_at`)} AS "arrivedAt"
    FROM consignments c ${consignmentJoins}
    JOIN consignment_items ci ON ci.consignment_id = c.id AND ci.removed_at IS NULL
    JOIN parcels p ON p.id = ci.parcel_id
    WHERE c.company_id = ${scope.companyId} ${within(sql`c.consignment_date`, scope)} ${eitherEnd(scope)}
    ORDER BY c.consignment_date, c.code, p.tracking_code`;
}

/** One row per consignment dispatched from the branch in the range. */
function dispatch(scope: CatalogScope) {
  return sql`
    SELECT ${consignmentColumns}, ${itemTotals}
    FROM consignments c ${consignmentJoins} ${itemJoins}
    WHERE c.company_id = ${scope.companyId} AND c.closed_at IS NOT NULL
      ${within(sql`c.closed_at`, scope)} ${branchIs(sql`c.source_id`, scope)}
    GROUP BY c.id, src.name, dst.name
    ORDER BY c.closed_at, c.code`;
}

/** One row per consignment of the range, for totals per route and status. */
function summary(scope: CatalogScope) {
  return sql`
    SELECT ${consignmentColumns}, ${itemTotals}
    FROM consignments c ${consignmentJoins} ${itemJoins}
    WHERE c.company_id = ${scope.companyId} ${within(sql`c.consignment_date`, scope)} ${eitherEnd(scope)}
    GROUP BY c.id, src.name, dst.name
    ORDER BY c.consignment_date, c.code`;
}

/** Parcel moves between places inside a branch (shelves, locations, warehouses). */
function internalTransfers(scope: CatalogScope) {
  return sql`
    SELECT t.reference_no AS "referenceNo", t.status::int AS "status", b.name AS "branchName",
      coalesce(sl.name, sw.name) AS "fromName", coalesce(dl.name, dw.name) AS "toName",
      (SELECT count(*)::int FROM parcel_internal_transfer_items i WHERE i.transfer_id = t.id) AS "parcels",
      tu.fullname AS "transferredBy", ${stamp(sql`t.transferred_at`)} AS "transferredAt",
      au.fullname AS "acknowledgedBy", ${stamp(sql`t.acknowledged_at`)} AS "acknowledgedAt",
      t.cancel_reason AS "cancelReason", ${stamp(sql`t.created_at`)} AS "createdAt"
    FROM parcel_internal_transfers t
    LEFT JOIN branches b ON b.id = t.branch_id
    LEFT JOIN locations sl ON sl.id = t.source_location_id
    LEFT JOIN warehouses sw ON sw.id = t.source_warehouse_id
    LEFT JOIN locations dl ON dl.id = t.destination_location_id
    LEFT JOIN warehouses dw ON dw.id = t.destination_warehouse_id
    LEFT JOIN users tu ON tu.id = t.transferred_by
    LEFT JOIN users au ON au.id = t.acknowledged_by
    WHERE t.company_id = ${scope.companyId} ${within(sql`t.created_at`, scope)}
      ${branchIs(sql`t.branch_id`, scope)}
    ORDER BY t.created_at, t.id`;
}

const dated = (
  key: string,
  summaryText: string,
  permission: string,
  query: CatalogReportDefinition['query'],
): CatalogReportDefinition => ({ key, summary: summaryText, permission, query, dated: true });

export const CONSIGNMENT_CATALOG_REPORTS: CatalogReportDefinition[] = [
  dated(
    'consignments-manifest',
    'Parcels on consignments in a date range',
    PermissionKeys.CanViewReportConsignmentsManifest,
    manifest,
  ),
  dated(
    'consignments-dispatch',
    'Consignments dispatched from a branch',
    PermissionKeys.CanViewReportConsignmentsDispatch,
    dispatch,
  ),
  dated(
    'consignments-summary',
    'Consignment totals per route and status',
    PermissionKeys.CanViewReportConsignmentsSummary,
    summary,
  ),
  dated(
    'transfers-internal',
    'Parcel transfers inside a branch',
    PermissionKeys.CanViewReportTransfersInternal,
    internalTransfers,
  ),
];
