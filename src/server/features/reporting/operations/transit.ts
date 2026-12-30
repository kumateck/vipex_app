import { sql } from 'drizzle-orm';
import { ParcelStatus } from '@/db/schemas/enums';
import type { TransitPeriod } from '@/shared/reporting';
import { equalsIf, stamp } from '../report-catalog/sql';
import { calendar } from './periods';
import { PAGE_SIZE, type OperationScope } from './scope';

export function fillTransitPeriods(scope: OperationScope, rows: TransitPeriod[]) {
  if (!scope.from) return rows;
  const byDate = new Map(rows.map((row) => [row.period, row]));
  return calendar(scope).map(
    (period) =>
      byDate.get(period) ?? {
        period,
        dispatched: 0,
        received: 0,
        inTransit: 0,
        overdue: 0,
        charges: 0,
      },
  );
}

// Adding a parcel starts transit. Consignment closure records receiving, not dispatch.
// Destination changes detach the parcel, so retain the latest onward leg separately.
function dispatches(scope: OperationScope) {
  return sql`WITH rerouted AS (
 SELECT DISTINCT ON (entity_id) entity_id, created_at
 FROM audit_logs WHERE company_id=${scope.companyId} AND entity_type='parcel'
 AND action='PARCEL_DESTINATION_CHANGED' AND metadata->>'phase' IN ('forward','in_transit')
 ORDER BY entity_id,created_at DESC
 ), legs AS (
 SELECT ci.parcel_id, ci.added_at AS sent, c.code
 FROM consignment_items ci JOIN consignments c ON c.id=ci.consignment_id
 WHERE ci.removed_at IS NULL AND c.company_id=${scope.companyId}
 UNION ALL
 SELECT r.entity_id,r.created_at,NULL FROM rerouted r
 WHERE NOT EXISTS(SELECT 1 FROM consignment_items ci WHERE ci.parcel_id=r.entity_id AND ci.removed_at IS NULL)
 ), matches AS (
 SELECT p.*, d.sent,d.code AS consignment,
 p.status=${ParcelStatus.IN_TRANSIT} AND p.received_at IS NULL AS moving,
 greatest(0,extract(epoch from (coalesce(p.received_at,${scope.now.toISOString()}::timestamp)-d.sent))) AS seconds
 FROM legs d JOIN parcels p ON p.id=d.parcel_id
 WHERE p.company_id=${scope.companyId} AND NOT p.is_deleted
 AND d.sent < ${scope.until!.toISOString()}::timestamp
 ${scope.from ? sql`AND d.sent >= ${scope.from.toISOString()}::timestamp` : sql``}
 ${equalsIf(sql`p.source_id`, scope.originId)}
 ${equalsIf(sql`p.destination_id`, scope.destinationId)}
 ${equalsIf(sql`p.pickup_location_id`, scope.locationId)}
 ${scope.waitingOnly ? sql`AND p.status=${ParcelStatus.IN_TRANSIT} AND p.received_at IS NULL` : sql``}
 )`;
}

export function transitPeriods(scope: OperationScope) {
  return sql`${dispatches(scope)}
 SELECT to_char(sent,${scope.monthly ? 'YYYY-MM' : 'YYYY-MM-DD'}) AS period,
 count(*)::int AS dispatched,count(received_at)::int AS received,
 count(*) FILTER(WHERE moving)::int AS "inTransit",
 count(*) FILTER(WHERE moving AND seconds>172800)::int AS overdue,
 sum(charge_psw)::float8 AS charges FROM matches GROUP BY 1 ORDER BY 1`;
}

export function transitItems(scope: OperationScope) {
  return sql`${dispatches(scope)}
 SELECT p.tracking_code AS tracking,p.booking_code AS booking,p.consignment,
 ${stamp(sql`p.sent`)} AS dispatched, ${stamp(sql`p.received_at`)} AS received,
 floor(p.seconds/3600)::int AS hours, floor(p.seconds/86400)::int AS days,
 src.name AS origin,dst.name AS branch,l.name AS location,p.parcel_details AS details,
 p.receiver_name_snapshot AS receiver,p.status,p.charge_psw::float8 AS charge
 FROM matches p JOIN branches src ON src.id=p.source_id JOIN branches dst ON dst.id=p.destination_id
 LEFT JOIN locations l ON l.id=p.pickup_location_id
 ORDER BY p.sent,p.id LIMIT ${PAGE_SIZE} OFFSET ${((scope.page ?? 1) - 1) * PAGE_SIZE}`;
}
