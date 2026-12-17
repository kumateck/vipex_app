import { and, between, eq, inArray, isNotNull, isNull, like, ne, sql } from 'drizzle-orm';
import { consignmentItems, parcelReconciliationCases, parcels, payments } from '@/db/schemas';
import type { DbExecutor } from './parcel-services/helpers';

/** Legacy executions unlinked consignments just before stamping executed_at. */
const LEGACY_UNLINK_WINDOW_MS = 2 * 60 * 1000;

export async function lockParcelReconciliationCaseRepo(id: string, executor: DbExecutor) {
  const [row] = await executor
    .select()
    .from(parcelReconciliationCases)
    .where(eq(parcelReconciliationCases.id, id))
    .for('update');
  return row ?? null;
}

export async function lockParcelForReversalRepo(id: string, executor: DbExecutor) {
  const [row] = await executor
    .select({
      id: parcels.id,
      companyId: parcels.companyId,
      trackingCode: parcels.trackingCode,
      bookingCode: parcels.bookingCode,
      status: parcels.status,
      isDeleted: parcels.isDeleted,
      deleteReason: parcels.deleteReason,
      chargePsw: parcels.chargePsw,
      plannedToBePaidPsw: parcels.plannedToBePaidPsw,
    })
    .from(parcels)
    .where(eq(parcels.id, id))
    .for('update');
  return row ?? null;
}

export async function hasActiveParcelWithTrackingCodeRepo(
  trackingCode: string,
  excludeParcelId: string,
  executor: DbExecutor,
) {
  const [row] = await executor
    .select({ id: parcels.id })
    .from(parcels)
    .where(
      and(
        eq(parcels.trackingCode, trackingCode),
        ne(parcels.id, excludeParcelId),
        eq(parcels.isDeleted, false),
      ),
    )
    .limit(1);
  return Boolean(row);
}

/** Payments the case voided, found by the void reason execution wrote. */
export async function listPaymentIdsVoidedByCaseRepo(
  parcelId: string,
  reasonPrefix: string,
  executor: DbExecutor,
) {
  const rows = await executor
    .select({ id: payments.id })
    .from(payments)
    .where(
      and(
        eq(payments.parcelId, parcelId),
        isNotNull(payments.voidedAt),
        like(payments.voidReason, `${reasonPrefix}%`),
      ),
    );
  return rows.map((row) => row.id);
}

/** Restores only payments still voided by this case; returns the ids restored. */
export async function restorePaymentsVoidedByCaseRepo(
  parcelId: string,
  paymentIds: string[],
  reasonPrefix: string,
  executor: DbExecutor,
) {
  if (paymentIds.length === 0) return [];
  const rows = await executor
    .update(payments)
    .set({ voidedAt: null, voidedBy: null, voidReason: null })
    .where(
      and(
        eq(payments.parcelId, parcelId),
        inArray(payments.id, paymentIds),
        isNotNull(payments.voidedAt),
        like(payments.voidReason, `${reasonPrefix}%`),
      ),
    )
    .returning({ id: payments.id });
  return rows.map((row) => row.id);
}

/** Legacy fallback: consignment items removed in the moments before the case was executed. */
export async function listLegacyUnlinkedConsignmentIdsRepo(
  parcelId: string,
  executedAt: Date,
  executor: DbExecutor,
) {
  const rows = await executor
    .select({ consignmentId: consignmentItems.consignmentId })
    .from(consignmentItems)
    .where(
      and(
        eq(consignmentItems.parcelId, parcelId),
        between(
          consignmentItems.removedAt,
          new Date(executedAt.getTime() - LEGACY_UNLINK_WINDOW_MS),
          new Date(executedAt.getTime() + 5_000),
        ),
      ),
    );
  return rows.map((row) => row.consignmentId);
}

/** Relinks unlinked items unless the parcel has since joined another consignment. */
export async function relinkConsignmentItemsRepo(
  parcelId: string,
  consignmentIds: string[],
  executor: DbExecutor,
) {
  if (consignmentIds.length === 0) return [];
  const [active] = await executor
    .select({ n: sql<number>`count(*)::int` })
    .from(consignmentItems)
    .where(and(eq(consignmentItems.parcelId, parcelId), isNull(consignmentItems.removedAt)));
  if ((active?.n ?? 0) > 0) return [];
  const rows = await executor
    .update(consignmentItems)
    .set({ removedAt: null })
    .where(
      and(
        eq(consignmentItems.parcelId, parcelId),
        inArray(consignmentItems.consignmentId, consignmentIds),
        isNotNull(consignmentItems.removedAt),
      ),
    )
    .returning({ consignmentId: consignmentItems.consignmentId });
  return rows.map((row) => row.consignmentId);
}
