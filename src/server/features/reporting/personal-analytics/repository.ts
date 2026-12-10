import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import type { PersonalAnalyticsScope } from './scope';

export type PersonalWorkCounts = {
  parcelsBooked: number;
  parcelsReceived: number;
  parcelsHandedOver: number;
  shiftSessions: number;
  shiftsCompleted: number;
  deliveriesAssigned: number;
  deliveriesCompleted: number;
  deliveriesReturned: number;
  callsMade: number;
  callsMadeAnswered: number;
  callsAnswered: number;
};

export type PersonalTakingsRow = {
  method: number;
  payments: number;
  grossPsw: number | string;
  netPsw: number | string;
  taxPsw: number | string;
};

const inRange = (column: ReturnType<typeof sql>, scope: PersonalAnalyticsScope) =>
  sql`${column} >= ${scope.start.toISOString()}::timestamp AND ${column} < ${scope.until.toISOString()}::timestamp`;

/** Counts of the user's own recorded actions; every subquery is limited to the user's company. */
export async function getPersonalWorkCounts(scope: PersonalAnalyticsScope) {
  const { companyId: company, userId: user } = scope;
  const rows = await db.execute(sql`SELECT
    (SELECT COUNT(*)::int FROM parcels p WHERE p.company_id = ${company} AND p.is_deleted = false
      AND p.created_by = ${user} AND ${inRange(sql`p.created_at`, scope)}) AS "parcelsBooked",
    (SELECT COUNT(*)::int FROM parcels p WHERE p.company_id = ${company} AND p.is_deleted = false
      AND p.received_by = ${user} AND ${inRange(sql`p.received_at`, scope)}) AS "parcelsReceived",
    (SELECT COUNT(*)::int FROM parcels p WHERE p.company_id = ${company} AND p.is_deleted = false
      AND p.confirmed_by = ${user} AND ${inRange(sql`p.confirmed_at`, scope)}) AS "parcelsHandedOver",
    (SELECT COUNT(*)::int FROM cashier_sessions_enhanced cs JOIN branches b ON b.id = cs.branch_id
      WHERE b.company_id = ${company} AND cs.cashier_id = ${user} AND cs.status <> 'CANCELLED'
      AND ${inRange(sql`COALESCE(cs.actual_start_time, cs.scheduled_start_time)`, scope)}) AS "shiftSessions",
    (SELECT COUNT(*)::int FROM cashier_sessions_enhanced cs JOIN branches b ON b.id = cs.branch_id
      WHERE b.company_id = ${company} AND cs.cashier_id = ${user} AND cs.status = 'COMPLETED'
      AND ${inRange(sql`COALESCE(cs.actual_start_time, cs.scheduled_start_time)`, scope)}) AS "shiftsCompleted",
    (SELECT COUNT(*)::int FROM deliveries d JOIN parcels p ON p.id = d.parcel_id
      WHERE p.company_id = ${company} AND d.rider_user_id = ${user}
      AND ${inRange(sql`d.rider_assigned_at`, scope)}) AS "deliveriesAssigned",
    (SELECT COUNT(*)::int FROM deliveries d JOIN parcels p ON p.id = d.parcel_id
      WHERE p.company_id = ${company} AND d.rider_user_id = ${user}
      AND ${inRange(sql`d.rider_completed_at`, scope)}) AS "deliveriesCompleted",
    (SELECT COUNT(*)::int FROM deliveries d JOIN parcels p ON p.id = d.parcel_id
      WHERE p.company_id = ${company} AND d.rider_user_id = ${user}
      AND ${inRange(sql`d.returned_at`, scope)}) AS "deliveriesReturned",
    (SELECT COUNT(*)::int FROM comm_call_sessions c WHERE c.company_id = ${company}
      AND c.initiator_user_id = ${user} AND ${inRange(sql`c.created_at`, scope)}) AS "callsMade",
    (SELECT COUNT(*)::int FROM comm_call_sessions c WHERE c.company_id = ${company}
      AND c.initiator_user_id = ${user} AND c.answered_at IS NOT NULL
      AND ${inRange(sql`c.created_at`, scope)}) AS "callsMadeAnswered",
    (SELECT COUNT(*)::int FROM comm_call_sessions c WHERE c.company_id = ${company}
      AND c.answered_by_user_id = ${user} AND ${inRange(sql`c.answered_at`, scope)}) AS "callsAnswered"
  `);
  return rows[0] as unknown as PersonalWorkCounts;
}

/** Payments the user took as cashier, by method; voided payments are left out. */
export async function listPersonalTakings(scope: PersonalAnalyticsScope) {
  const rows = await db.execute(sql`SELECT pay.method, COUNT(*)::int AS payments,
      SUM(pay.gross_amount_psw)::bigint AS "grossPsw", SUM(pay.net_amount_psw)::bigint AS "netPsw",
      SUM(pay.tax_total_psw)::bigint AS "taxPsw"
    FROM payments pay
    WHERE pay.company_id = ${scope.companyId} AND pay.cashier_user_id = ${scope.userId}
      AND pay.voided_at IS NULL AND ${inRange(sql`pay.received_at`, scope)}
    GROUP BY pay.method ORDER BY pay.method`);
  return rows as unknown as PersonalTakingsRow[];
}
