import { ilike, or, sql, type SQL } from 'drizzle-orm';
import { parcels } from '@/db/schemas';
import type { ParcelPhoneRole } from '../parcel-booking-phone';

/**
 * `scan` filters each parcel in scope; `indexed` lets PostgreSQL combine one index per condition
 * and is chosen only while every search index is valid (see parcel-search-index-readiness.ts).
 * Without those indexes `indexed` is much slower, so callers must not pick it themselves.
 */
export type ParcelSearchMode = 'scan' | 'indexed';

/**
 * Parcel search that reads only the parcel row, so lists and counts do not join three customer
 * records just to filter. Both modes match exactly what the former joined search matched:
 * - codes, return tag and staff name on the parcel itself;
 * - a sender, receiver or second-receiver name from the parcel's snapshot when it is not blank,
 *   otherwise from the linked customer's full name (the list's displayed name);
 * - the sender, receiver or second receiver's booking phone when captured, otherwise the linked customer's phones.
 */
export function parcelSearchCondition(search: string, mode: ParcelSearchMode = 'scan'): SQL {
  const pattern = `%${search}%`;
  const parcelColumns = [
    ilike(parcels.bookingCode, pattern),
    ilike(parcels.relatedStaffNameSnapshot, pattern),
    ilike(parcels.returnTag, pattern),
    ilike(parcels.trackingCode, pattern),
  ];
  const parties = [
    [sql`${parcels.senderNameSnapshot}`, sql`${parcels.senderId}`, 'sender'],
    [sql`${parcels.receiverNameSnapshot}`, sql`${parcels.receiverId}`, 'receiver'],
    [
      sql`${parcels.secondReceiverNameSnapshot}`,
      sql`${parcels.secondReceiverId}`,
      'secondReceiver',
    ],
  ] as const;
  const conditions = mode === 'indexed' ? indexedParty(pattern) : scannedParty(pattern);
  return or(
    ...parcelColumns,
    ...parties.map(([snapshot, customerId]) => conditions.name(snapshot, customerId)),
    ...parties.map(([, customerId, role]) => conditions.phone(customerId, role)),
  )!;
}

/**
 * Customer IDs come from `= any(array(select ...))`, which PostgreSQL runs once per query. The
 * former `in (select ...)` let the planner re-run each customer lookup for every parcel when a
 * small `limit` made it walk parcels in sort order; a company-wide search for a rare term then
 * ran for over 40 minutes per request and exhausted the connection pool (2026-12-05).
 */
function scannedParty(pattern: string) {
  const nameCustomers = sql`array(select search_name.id from customers search_name where search_name.fullname ilike ${pattern})`;
  const phoneCustomers = sql`array(select search_phone.id from customers search_phone where search_phone.telephone ilike ${pattern} or search_phone.telephone2 ilike ${pattern})`;
  return {
    name: (snapshot: SQL, customerId: SQL) =>
      sql`(case when coalesce(btrim(${snapshot}), '') <> ''
        then btrim(${snapshot}) ilike ${pattern}
        else ${customerId} = any(${nameCustomers}) end)`,
    phone: (customerId: SQL, role: ParcelPhoneRole) =>
      phoneMatch(customerId, role, pattern, phoneCustomers),
  };
}

/**
 * Same matches as `scannedParty`, written so each branch can use an index: the trimmed snapshot
 * through its trigram index and customer IDs through the parcel's customer ID index. A blank
 * snapshot can only differ here when the pattern matches an empty string, and such a pattern
 * also matches every booking code, so the overall result is unchanged.
 */
function indexedParty(pattern: string) {
  const customerIds = (match: SQL) =>
    sql`array(select search_customer.id from customers search_customer where ${match})`;
  const nameIds = customerIds(sql`search_customer.fullname ilike ${pattern}`);
  const phoneIds = customerIds(
    sql`search_customer.telephone ilike ${pattern} or search_customer.telephone2 ilike ${pattern}`,
  );
  return {
    name: (snapshot: SQL, customerId: SQL) =>
      sql`(btrim(${snapshot}) ilike ${pattern}
        or (coalesce(btrim(${snapshot}), '') = '' and ${customerId} = any(${nameIds})))`,
    phone: (customerId: SQL, role: ParcelPhoneRole) =>
      phoneMatch(customerId, role, pattern, phoneIds),
  };
}

// Include the customer ID on both branches so the indexed plan can still use parcel party indexes.
function phoneMatch(customerId: SQL, role: ParcelPhoneRole, pattern: string, originalIds: SQL) {
  const phones = sql`${parcels.bookingPhoneOverrides}->cast(${role} as text)`;
  const routingIds = sql`array(select c.id from customers c where c.booking_telephone is not null and (c.booking_telephone ilike ${pattern} or c.booking_telephone2 ilike ${pattern}))`;
  return sql`((${customerId} = any(${originalIds}) and ${phones} is null)
    or (${customerId} = any(${routingIds}) and (${phones}->>0 ilike ${pattern} or ${phones}->>1 ilike ${pattern})))`;
}
