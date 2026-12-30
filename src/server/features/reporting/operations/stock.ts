import { sql } from 'drizzle-orm';
import { ParcelStatus } from '@/db/schemas/enums';
import { branchIs, equalsIf, stamp } from '../report-catalog/sql';
import { PAGE_SIZE, type OperationScope } from './scope';

const waiting = sql`p.status IN (${ParcelStatus.ARRIVED_AT_DESTINATION},
  ${ParcelStatus.CUSTOMER_CONTACTED}, ${ParcelStatus.AWAITING_PICKUP})`;

function received(scope: OperationScope) {
  return sql`WHERE p.company_id = ${scope.companyId} AND NOT p.is_deleted
    ${scope.status !== undefined ? sql`AND p.status = ${scope.status}` : sql``}
    AND p.received_at < ${scope.until!.toISOString()}::timestamp
    ${scope.from ? sql`AND p.received_at >= ${scope.from.toISOString()}::timestamp` : sql``}
    ${branchIs(sql`p.destination_id`, scope)}
    ${equalsIf(sql`p.pickup_location_id`, scope.locationId)}
    ${equalsIf(sql`p.receiving_office_id`, scope.officeId)}
    ${
      scope.departmentId
        ? sql`AND EXISTS (
      SELECT 1 FROM users u JOIN employees e ON e.id = u.employee_id AND e.company_id = u.company_id
      WHERE u.id = p.received_by AND u.company_id = p.company_id AND e.department_id = ${scope.departmentId}
    )`
        : sql``
    }`;
}

export function stockPeriods(scope: OperationScope) {
  return sql`SELECT to_char(p.received_at, ${scope.monthly ? 'YYYY-MM' : 'YYYY-MM-DD'}) AS period,
    count(*)::int AS received, count(*) FILTER (WHERE ${waiting})::int AS waiting
    FROM parcels p ${received(scope)} GROUP BY 1 ORDER BY 1`;
}

export function stockStatusTotals(scope: OperationScope) {
  return sql`SELECT p.status,count(*)::int AS count FROM parcels p
 ${received(scope)} ${scope.waitingOnly ? sql`AND ${waiting}` : sql``}
 GROUP BY p.status ORDER BY count(*) DESC,p.status`;
}

export function stockItems(scope: OperationScope) {
  return sql`SELECT p.tracking_code AS tracking, p.booking_code AS booking,
    ${stamp(sql`p.received_at`)} AS received, dst.name AS branch, src.name AS origin,
    l.name AS location, o.name AS office, p.parcel_details AS details,
    p.receiver_name_snapshot AS receiver, p.status,
    greatest(0, ${scope.now.toISOString()}::date - p.received_at::date) AS days
    FROM parcels p JOIN branches dst ON dst.id = p.destination_id
    JOIN branches src ON src.id = p.source_id
    LEFT JOIN locations l ON l.id = p.pickup_location_id
    LEFT JOIN receiving_offices o ON o.id = p.receiving_office_id
    ${received(scope)} ${scope.waitingOnly ? sql`AND ${waiting}` : sql``}
    ORDER BY p.received_at, p.id LIMIT ${PAGE_SIZE} OFFSET ${((scope.page ?? 1) - 1) * PAGE_SIZE}`;
}
