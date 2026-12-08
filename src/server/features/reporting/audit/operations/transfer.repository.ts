import { and, asc, count, countDistinct, eq, sql } from 'drizzle-orm';
import {
  parcelInternalTransferItems as items,
  parcelInternalTransfers as transfers,
  parcels,
} from '@/db/schemas';
import { ParcelInternalTransferStatus as Status } from '@/db/schemas/enums';
import type { EvidenceTransaction } from '../evidence/register';
import type { EvidenceScope } from '../evidence/scope';
import { withinEvidencePeriod } from './conditions';

const pending = eq(transfers.status, Status.PENDING);
const row = {
  transferId: transfers.id,
  referenceNo: transfers.referenceNo,
  branchId: transfers.branchId,
  sourceHolderType: transfers.sourceHolderType,
  sourceLocationId: transfers.sourceLocationId,
  sourceWarehouseId: transfers.sourceWarehouseId,
  destinationHolderType: transfers.destinationHolderType,
  destinationLocationId: transfers.destinationLocationId,
  destinationWarehouseId: transfers.destinationWarehouseId,
  parcelId: parcels.id,
  bookingCode: parcels.bookingCode,
  trackingCode: parcels.trackingCode,
  status: transfers.status,
  transferredAt: transfers.transferredAt,
  transferredByUserId: transfers.transferredBy,
  acknowledgedAt: transfers.acknowledgedAt,
  acknowledgedByUserId: transfers.acknowledgedBy,
  cancelledAt: transfers.cancelledAt,
  cancelledByUserId: transfers.cancelledBy,
  cancelReason: transfers.cancelReason,
};

export async function listInternalTransfers(
  tx: EvidenceTransaction,
  scope: EvidenceScope,
  filters: { pendingOnly?: boolean; transferId?: string },
  limit: number,
  offset: number,
) {
  const where = and(
    eq(transfers.companyId, scope.companyId),
    scope.branchId ? eq(transfers.branchId, scope.branchId) : undefined,
    withinEvidencePeriod(transfers.transferredAt, scope),
    filters.transferId ? eq(transfers.id, filters.transferId) : undefined,
    filters.pendingOnly ? pending : undefined,
  );
  const membership = eq(items.transferId, transfers.id);
  const [totals] = await tx
    .select({
      totalRecords: count(),
      transfers: countDistinct(transfers.id),
      parcelItems: count(items.parcelId),
      pendingTransfers:
        sql<number>`count(distinct ${transfers.id}) filter (where ${pending})`.mapWith(Number),
    })
    .from(transfers)
    .leftJoin(items, membership)
    .where(where);
  const rows = await tx
    .select(row)
    .from(transfers)
    .leftJoin(items, membership)
    .leftJoin(
      parcels,
      and(eq(parcels.id, items.parcelId), eq(parcels.companyId, transfers.companyId)),
    )
    .where(where)
    .orderBy(asc(transfers.transferredAt), asc(transfers.id), asc(items.parcelId))
    .limit(limit)
    .offset(offset);

  return { totals: totals!, rows, columns: Object.keys(row) as (keyof typeof row)[] };
}
