import { sql } from 'drizzle-orm';
import { CashierType, DeliveryMode, ParcelStatus, PaymentComponent } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, stamp, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

/** Handed over by the rider, not yet completed by the delivery cashier. */
const AWAITING = sql`(d.delivered_at IS NULL AND d.status = 'RIDER_GIVEN_PARCEL_TO_CUSTOMER'
  AND p.status = ${ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER})`;

const STATUS_FILTER = {
  completed: sql` AND d.delivered_at IS NOT NULL`,
  'awaiting-cashier': sql` AND ${AWAITING}`,
};
const FEE_FILTER = {
  'with-fee': sql` AND d.charge_psw > 0`,
  'no-fee': sql` AND d.charge_psw = 0`,
};

/** Completion date, or the rider's handover date while the delivery awaits the cashier. */
const DELIVERED = sql`COALESCE(d.delivered_at, CASE WHEN ${AWAITING} THEN d.rider_completed_at END)`;

/**
 * Home deliveries handed to the receiver: completed by the delivery cashier, or still awaiting the
 * cashier. Reversing a completion clears `delivered_at`, so it awaits the cashier again. The cashier is whoever completed the delivery; deliveries
 * completed by the older flow did not record that, so their delivery payment names the cashier.
 */
function homeDeliveryFees(scope: CatalogScope) {
  return sql`
    SELECT d.id,
      CASE WHEN d.delivered_at IS NULL THEN 'awaiting-cashier' ELSE 'completed' END AS "status", p.booking_code AS "bookingCode",
      COALESCE(NULLIF(btrim(p.receiver_name_snapshot), ''), rc.fullname) AS "receiverName",
      COALESCE(p.booking_phone_overrides->'receiver'->>0, rc.telephone) AS "receiverPhone",
      ${stamp(DELIVERED)} AS "deliveredAt",
      d.charge_psw::float8 AS "deliveryFeePsw", p.charge_psw::float8 AS "parcelAmountPsw",
      (d.charge_psw + p.charge_psw)::float8 AS "totalPsw",
      r.fullname AS "riderName", 
      CASE WHEN d.delivered_at IS NOT NULL THEN COALESCE(cu.fullname, pay.fullname) END AS "cashierName"
    FROM deliveries d
    JOIN parcels p ON p.id = d.parcel_id
    LEFT JOIN customers rc ON rc.id = p.receiver_id
    LEFT JOIN users r ON r.id = d.rider_user_id
    LEFT JOIN users cu ON cu.id = d.confirmed_by AND d.status = 'DELIVERED_AT_HOME'
    LEFT JOIN LATERAL (
      SELECT u.fullname FROM payments x JOIN users u ON u.id = x.cashier_user_id
      WHERE x.parcel_id = p.id AND x.voided_at IS NULL AND x.cashier_type = ${CashierType.DELIVERY}
      ORDER BY (x.component = ${PaymentComponent.DELIVERY_FEE}) DESC, x.received_at DESC, x.id
      LIMIT 1) pay ON true
    WHERE p.company_id = ${scope.companyId} AND p.is_deleted = false
      AND d.is_deleted = false AND d.mode = ${DeliveryMode.DOORSTEP}
      ${within(DELIVERED, scope)} ${branchIs(sql`p.destination_id`, scope)}
      ${scope.deliveryStatus ? STATUS_FILTER[scope.deliveryStatus] : sql``}
      ${scope.feeCharge ? FEE_FILTER[scope.feeCharge] : sql``}
    ORDER BY ${DELIVERED}, d.id`;
}

export const HOME_DELIVERY_CATALOG_REPORTS: CatalogReportDefinition[] = [
  {
    key: 'parcels-home-delivery-fees',
    summary: 'Fees charged on home deliveries in a date range',
    permission: PermissionKeys.CanViewReportParcelsHomeDeliveryFees,
    query: homeDeliveryFees,
    dated: true,
  },
];
