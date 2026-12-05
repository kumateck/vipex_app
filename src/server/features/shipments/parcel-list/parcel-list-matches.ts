import { and, count, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { deliveries, parcels, pickupQueues } from '@/db/schemas';
import type { PgSelect } from 'drizzle-orm/pg-core';
import { SEARCH_COUNT_LIMIT } from '@/shared/pagination/record-total';
import { normalizePickupQueueCode } from '@/shared/shipments/pickup-queue-code';
import type { DbExecutor, ListParcelsParams } from '../parcel-repositories/parcel-repository.types';
import type { createParcelListContext } from './parcel-list-context';
import type { createParcelListOrder } from './parcel-list-order';

type ParcelListContext = ReturnType<typeof createParcelListContext>;
type ParcelListOrder = ReturnType<typeof createParcelListOrder>;

/** One page row: the parcel and the delivery joined to it (null when it has none). */
export type ParcelListPageKey = { parcelId: string; deliveryId: string | null };

function pickupQueueFilterNeeded(p: ListParcelsParams) {
  return (
    typeof p.hasPickupQueue === 'boolean' ||
    Boolean(p.shelfPickerAssigned) ||
    Boolean(p.shelfPickerUserId) ||
    Boolean(p.pickupQueueTodayOnly && normalizePickupQueueCode(p.parcelCode))
  );
}

function pickupQueueOrderNeeded(p: ListParcelsParams) {
  return (
    Boolean(p.shelfPickerAssignmentOrder) ||
    (p.sort ?? []).some((item) => item.field === 'pickupQueueNumber')
  );
}

/**
 * Parcels matching the list filters, joined only to the tables the filters (and, for a page,
 * the sort) read. Every optional join matches at most one row per parcel, so it never changes
 * which rows match. `deliveries` is always joined because a parcel can have more than one
 * delivery and the list shows one row per delivery; both the total and the page count those rows.
 */
function withMatchJoins<T extends PgSelect>(
  query: T,
  p: ListParcelsParams,
  { ci, cg }: ParcelListContext,
  { pickupQueueJoin, whereClause }: ParcelListOrder,
  forPage: boolean,
): T {
  // The selections are explicit and never read joined columns directly, so these joins do not
  // change the result type; drizzle's dynamic builder still types each join as a new query.
  let joined = query;
  if (p.sentDate || p.consignmentNumber?.trim()) {
    joined = joined
      .leftJoin(ci, and(eq(ci.parcelId, parcels.id), isNull(ci.removedAt)))
      .leftJoin(cg, eq(cg.id, ci.consignmentId)) as unknown as T;
  }
  if (pickupQueueFilterNeeded(p) || (forPage && pickupQueueOrderNeeded(p))) {
    joined = joined.leftJoin(pickupQueues, pickupQueueJoin) as unknown as T;
  }
  return joined
    .leftJoin(deliveries, eq(deliveries.parcelId, parcels.id))
    .where(whereClause) as unknown as T;
}

/**
 * Total for the list. Searches count at most `countLimit` matches (the search condition reads
 * only the parcel row), reporting a lower bound past that.
 */
export async function countParcelListMatches(
  p: ListParcelsParams,
  context: ParcelListContext,
  order: ParcelListOrder,
  executor: DbExecutor = db,
) {
  const countLimit = p.search ? Math.max(SEARCH_COUNT_LIMIT, p.offset + p.limit) : null;
  const filtered = withMatchJoins(
    executor
      .select(countLimit ? { c: sql<number>`1` } : { c: count() })
      .from(parcels)
      .$dynamic(),
    p,
    context,
    order,
    false,
  );
  const [countRow] = countLimit
    ? await executor
        .select({ c: count() })
        .from(filtered.limit(countLimit + 1).as('search_matches'))
    : await filtered;
  const matched = Number((countRow?.c as unknown as bigint) ?? 0n);
  const totalRecordsIsLowerBound = countLimit !== null && matched > countLimit;
  return {
    totalRecords: totalRecordsIsLowerBound ? (countLimit as number) : matched,
    totalRecordsIsLowerBound,
  };
}

/**
 * Step 1 of the list: the requested page as (parcel, delivery) keys, in display order, without
 * building display rows for every match.
 */
export async function selectParcelListPageKeys(
  p: ListParcelsParams,
  context: ParcelListContext,
  order: ParcelListOrder,
  executor: DbExecutor = db,
): Promise<ParcelListPageKey[]> {
  return withMatchJoins(
    executor
      .select({ parcelId: parcels.id, deliveryId: sql<string | null>`${deliveries.id}` })
      .from(parcels)
      .$dynamic(),
    p,
    context,
    order,
    true,
  )
    .orderBy(...order.orderBy)
    .limit(p.limit)
    .offset(p.offset);
}
