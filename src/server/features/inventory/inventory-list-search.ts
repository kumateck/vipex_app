import { ilike, or, sql, type SQL } from 'drizzle-orm';
import {
  inventoryLocations,
  products,
  stockCountSessions,
  stockLots,
  stockReservations,
} from '@/db/schemas/inventory';
import { containsPattern } from '@/server/utils/like-pattern';

/*
 * Search conditions for the stock lot, count session and reservation lists. Each returns null for
 * a blank search. Product and location lookups are company-scoped id lists computed once per query
 * (`= any(array(select …))`); the caller keeps its own company condition as well.
 */

function productIdsMatching(companyId: string, q: string) {
  return sql`array(
    select ${products.id} from ${products}
    where ${products.companyId} = ${companyId}
      and (${products.name} ilike ${q} or ${products.sku} ilike ${q}))`;
}

function locationIdsMatching(companyId: string, q: string) {
  return sql`array(
    select ${inventoryLocations.id} from ${inventoryLocations}
    where ${inventoryLocations.companyId} = ${companyId}
      and ${inventoryLocations.isDeleted} = false
      and ${inventoryLocations.name} ilike ${q})`;
}

/** Lots: batch number, supplier batch number, product name or SKU, location name. */
export function stockLotsSearch(companyId: string, search?: string | null): SQL | null {
  const q = containsPattern(search);
  if (!q) return null;
  return or(
    ilike(stockLots.batchNumber, q),
    ilike(stockLots.supplierBatchNumber, q),
    sql`${stockLots.productId} = any(${productIdsMatching(companyId, q)})`,
    sql`${stockLots.locationId} = any(${locationIdsMatching(companyId, q)})`,
  )!;
}

/** Count sessions: session number, notes, location name. */
export function stockCountSessionsSearch(companyId: string, search?: string | null): SQL | null {
  const q = containsPattern(search);
  if (!q) return null;
  return or(
    ilike(stockCountSessions.sessionNo, q),
    ilike(stockCountSessions.notes, q),
    sql`${stockCountSessions.locationId} = any(${locationIdsMatching(companyId, q)})`,
  )!;
}

/** Reservations: notes, product name or SKU, requester location name. */
export function stockReservationsSearch(companyId: string, search?: string | null): SQL | null {
  const q = containsPattern(search);
  if (!q) return null;
  return or(
    ilike(stockReservations.notes, q),
    sql`${stockReservations.productId} = any(${productIdsMatching(companyId, q)})`,
    sql`${stockReservations.requesterLocationId} = any(${locationIdsMatching(companyId, q)})`,
  )!;
}
