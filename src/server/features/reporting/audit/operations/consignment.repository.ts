import { and, asc, count, countDistinct, eq, isNull, sql } from 'drizzle-orm';
import { consignmentItems as items, consignments, parcels } from '@/db/schemas';
import { ConsignmentReceivingStatus } from '@/db/schemas/enums';
import type { EvidenceTransaction } from '../evidence/register';
import type { EvidenceScope } from '../evidence/scope';
import { atEitherBranch, countMatching, withinEvidencePeriod } from './conditions';

const missing = sql<boolean>`(${items.parcelId} is not null and ${items.arrivedAt} is null)`;
const hasException = sql<boolean>`(${missing} or ${consignments.closedWithExceptions}
  or ${consignments.status} = ${ConsignmentReceivingStatus.CLOSED_WITH_EXCEPTIONS})`;
const row = {
  consignmentId: consignments.id,
  manifestCode: consignments.code,
  manifestDate: consignments.consignmentDate,
  sourceBranchId: consignments.sourceId,
  destinationBranchId: consignments.destinationId,
  receivingStatus: consignments.status,
  closedWithExceptions: consignments.closedWithExceptions,
  closedAt: consignments.closedAt,
  closedByUserId: consignments.closedBy,
  closeExceptionReason: consignments.closeExceptionReason,
  parcelId: parcels.id,
  bookingCode: parcels.bookingCode,
  trackingCode: parcels.trackingCode,
  addedAt: items.addedAt,
  arrivedAt: items.arrivedAt,
  arrivedByUserId: items.arrivedBy,
  missing,
  hasException,
};

export async function listConsignmentReceiving(
  tx: EvidenceTransaction,
  scope: EvidenceScope,
  filters: { exceptionsOnly?: boolean; consignmentId?: string },
  limit: number,
  offset: number,
) {
  const where = and(
    eq(consignments.companyId, scope.companyId),
    atEitherBranch(scope, consignments.sourceId, consignments.destinationId),
    withinEvidencePeriod(consignments.consignmentDate, scope),
    filters.consignmentId ? eq(consignments.id, filters.consignmentId) : undefined,
    filters.exceptionsOnly ? hasException : undefined,
  );
  const activeItems = and(eq(items.consignmentId, consignments.id), isNull(items.removedAt));
  const [totals] = await tx
    .select({
      totalRecords: count(),
      consignments: countDistinct(consignments.id),
      expectedItems: count(items.parcelId),
      arrivedItems: count(items.arrivedAt),
      missingItems: countMatching(missing),
      exceptionRows: countMatching(hasException),
    })
    .from(consignments)
    .leftJoin(items, activeItems)
    .where(where);
  const rows = await tx
    .select(row)
    .from(consignments)
    .leftJoin(items, activeItems)
    .leftJoin(
      parcels,
      and(eq(parcels.id, items.parcelId), eq(parcels.companyId, consignments.companyId)),
    )
    .where(where)
    .orderBy(asc(consignments.consignmentDate), asc(consignments.id), asc(items.parcelId))
    .limit(limit)
    .offset(offset);

  return { totals: totals!, rows, columns: Object.keys(row) as (keyof typeof row)[] };
}
