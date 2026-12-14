import { sql, type SQL } from 'drizzle-orm';
import { ParcelStatus } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, stamp, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

/** Parcels waiting for the receiver at the destination (the Parcel Analytics definition). */
const WAITING = sql`(${ParcelStatus.ARRIVED_AT_DESTINATION}, ${ParcelStatus.CUSTOMER_CONTACTED}, ${ParcelStatus.AWAITING_PICKUP})`;

/** Common parcel columns: route, people, status and charge. */
const parcelColumns = sql`
  p.id, p.tracking_code AS "trackingCode", p.booking_code AS "bookingCode",
  p.status::int AS "status", src.name AS "sourceName", dst.name AS "destinationName",
  p.sender_name_snapshot AS "senderName", p.receiver_name_snapshot AS "receiverName",
  COALESCE(p.booking_phone_overrides->'receiver'->>0, rc.telephone) AS "receiverPhone", p.charge_psw::float8 AS "chargePsw",
  ${stamp(sql`p.created_at`)} AS "createdAt", ${stamp(sql`p.received_at`)} AS "receivedAt"`;

const parcelJoins = sql`
  LEFT JOIN branches src ON src.id = p.source_id
  LEFT JOIN branches dst ON dst.id = p.destination_id
  LEFT JOIN customers rc ON rc.id = p.receiver_id`;

const live = (scope: CatalogScope) =>
  sql`p.company_id = ${scope.companyId} AND p.is_deleted = false`;

/** Days a waiting parcel has been at the destination. */
const ageDays = (scope: CatalogScope) =>
  sql`floor(greatest(extract(epoch FROM (${scope.now.toISOString()}::timestamp - p.received_at)) / 86400, 0))::int`;

function waitingParcels(scope: CatalogScope, minDays = 0) {
  return sql`
    SELECT ${parcelColumns}, ${ageDays(scope)} AS "ageDays"
    FROM parcels p ${parcelJoins}
    WHERE ${live(scope)} AND p.status IN ${WAITING} AND p.received_at IS NOT NULL
      ${branchIs(sql`p.destination_id`, scope)}
      ${minDays ? sql` AND p.received_at <= ${scope.now.toISOString()}::timestamp - make_interval(days => ${minDays})` : sql``}
    ORDER BY p.received_at, p.id`;
}

/** Parcels on a consignment that has left and not yet arrived. */
function inTransit(scope: CatalogScope, side: 'source' | 'destination') {
  const branch = side === 'source' ? sql`p.source_id` : sql`p.destination_id`;
  return sql`
    SELECT ${parcelColumns}, c.code AS "consignmentCode",
      ${stamp(sql`c.closed_at`)} AS "dispatchedAt",
      floor(greatest(extract(epoch FROM (${scope.now.toISOString()}::timestamp - coalesce(c.closed_at, ci.added_at))) / 3600, 0))::int AS "hoursInTransit"
    FROM parcels p ${parcelJoins}
    LEFT JOIN consignment_items ci ON ci.parcel_id = p.id AND ci.removed_at IS NULL
    LEFT JOIN consignments c ON c.id = ci.consignment_id
    WHERE ${live(scope)} AND p.status = ${ParcelStatus.IN_TRANSIT} ${branchIs(branch, scope)}
    ORDER BY coalesce(c.closed_at, ci.added_at, p.created_at), p.id`;
}

/** One row per booking: parcels, charges, sender and cashier. */
function bookings(scope: CatalogScope) {
  return sql`
    SELECT p.booking_id AS "bookingId", min(p.booking_code) AS "bookingCode",
      ${stamp(sql`min(p.created_at)`)} AS "createdAt", min(src.name) AS "sourceName",
      min(p.sender_name_snapshot) AS "senderName", count(*)::int AS "parcels",
      count(DISTINCT p.destination_id)::int AS "destinations",
      sum(p.charge_psw)::float8 AS "chargePsw", min(u.fullname) AS "createdByName"
    FROM parcels p
    LEFT JOIN branches src ON src.id = p.source_id
    LEFT JOIN users u ON u.id = p.created_by
    WHERE ${live(scope)} ${within(sql`p.created_at`, scope)} ${branchIs(sql`p.source_id`, scope)}
    GROUP BY p.booking_id
    ORDER BY min(p.created_at), p.booking_id`;
}

/** Milestones of each parcel booked in the range, at either end of its route. */
function tracking(scope: CatalogScope) {
  const branch = scope.branchId
    ? sql` AND (p.source_id = ${scope.branchId} OR p.destination_id = ${scope.branchId})`
    : sql``;
  return sql`
    SELECT ${parcelColumns}, ${stamp(sql`p.confirmed_at`)} AS "confirmedAt",
      c.code AS "consignmentCode", ${stamp(sql`ci.added_at`)} AS "loadedAt",
      ${stamp(sql`c.closed_at`)} AS "dispatchedAt", ${stamp(sql`ci.arrived_at`)} AS "arrivedAt",
      ${stamp(sql`d.delivered_at`)} AS "deliveredAt"
    FROM parcels p ${parcelJoins}
    LEFT JOIN LATERAL (SELECT * FROM consignment_items x WHERE x.parcel_id = p.id
      ORDER BY x.added_at DESC LIMIT 1) ci ON true
    LEFT JOIN consignments c ON c.id = ci.consignment_id
    LEFT JOIN LATERAL (SELECT delivered_at FROM deliveries y WHERE y.parcel_id = p.id
      AND y.is_deleted = false ORDER BY y.created_at DESC LIMIT 1) d ON true
    WHERE ${live(scope)} ${within(sql`p.created_at`, scope)} ${branch}
    ORDER BY p.created_at, p.id`;
}

/** Home deliveries the rider brought back undelivered in the range. */
function failedDeliveries(scope: CatalogScope) {
  return sql`
    SELECT ${parcelColumns}, r.fullname AS "riderName", d.dropoff_address AS "address",
      ${stamp(sql`d.rider_assigned_at`)} AS "assignedAt", ${stamp(sql`d.returned_at`)} AS "returnedAt"
    FROM deliveries d
    JOIN parcels p ON p.id = d.parcel_id ${parcelJoins}
    LEFT JOIN users r ON r.id = d.rider_user_id
    WHERE ${live(scope)} AND d.is_deleted = false AND d.returned_at IS NOT NULL
      ${within(sql`d.returned_at`, scope)} ${branchIs(sql`p.destination_id`, scope)}
    ORDER BY d.returned_at, d.id`;
}

const parcel = (
  key: string,
  summary: string,
  permission: string,
  query: (scope: CatalogScope) => SQL,
  dated = false,
): CatalogReportDefinition => ({ key, summary, permission, query, dated });

export const PARCEL_CATALOG_REPORTS: CatalogReportDefinition[] = [
  parcel(
    'parcels-bookings',
    'Bookings made in a date range',
    PermissionKeys.CanViewReportParcelsBookings,
    bookings,
    true,
  ),
  parcel(
    'parcels-tracking',
    'Milestones of parcels booked in a date range',
    PermissionKeys.CanViewReportParcelsTracking,
    tracking,
    true,
  ),
  parcel(
    'parcels-in-transit-out',
    'Parcels in transit from a branch',
    PermissionKeys.CanViewReportParcelsInTransitOutgoing,
    (s) => inTransit(s, 'source'),
  ),
  parcel(
    'parcels-in-transit-in',
    'Parcels in transit to a branch',
    PermissionKeys.CanViewReportParcelsInTransitIncoming,
    (s) => inTransit(s, 'destination'),
  ),
  parcel(
    'parcels-failed',
    'Home deliveries returned undelivered',
    PermissionKeys.CanViewReportParcelsFailed,
    failedDeliveries,
    true,
  ),
  parcel(
    'parcels-aging',
    'Parcels waiting for collection, by age',
    PermissionKeys.CanViewReportParcelsAging,
    (s) => waitingParcels(s),
  ),
  parcel(
    'parcels-uncollected',
    'Parcels waiting for collection for 7 days or more',
    PermissionKeys.CanViewReportParcelsUncollected,
    (s) => waitingParcels(s, 7),
  ),
];
