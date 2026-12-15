import { and, asc, count, eq, isNull, sql } from 'drizzle-orm';
import { consignments, parcelDiscrepancies as discrepancies, parcels } from '@/db/schemas';
import type { EvidenceTransaction } from '../evidence/register';
import type { EvidenceScope } from '../evidence/scope';
import { countMatching, withinEvidencePeriod } from './conditions';

const open = eq(discrepancies.status, 0);
const row = {
  discrepancyId: discrepancies.id,
  branchId: discrepancies.branchId,
  parcelId: discrepancies.parcelId,
  consignmentId: discrepancies.consignmentId,
  manifestCode: consignments.code,
  bookingCode: sql<
    string | null
  >`coalesce(nullif(${discrepancies.bookingCode}, ''), ${parcels.bookingCode})`,
  trackingCode: sql<
    string | null
  >`coalesce(nullif(${discrepancies.trackingCode}, ''), ${parcels.trackingCode})`,
  discrepancyType: discrepancies.discrepancyType,
  status: discrepancies.status,
  reportedAt: discrepancies.createdAt,
  reportedByUserId: discrepancies.createdBy,
  resolvedAt: discrepancies.resolvedAt,
  resolvedByUserId: discrepancies.resolvedBy,
};

export async function listDiscrepancies(
  tx: EvidenceTransaction,
  scope: EvidenceScope,
  filters: { openOnly?: boolean; consignmentId?: string },
  limit: number,
  offset: number,
) {
  const where = and(
    eq(discrepancies.companyId, scope.companyId),
    scope.branchId ? eq(discrepancies.branchId, scope.branchId) : undefined,
    withinEvidencePeriod(discrepancies.createdAt, scope),
    filters.openOnly ? open : undefined,
    filters.consignmentId ? eq(discrepancies.consignmentId, filters.consignmentId) : undefined,
  );
  const [totals] = await tx
    .select({
      totalRecords: count(),
      open: countMatching(open),
      resolved: countMatching(eq(discrepancies.status, 1)),
      withoutParcel: countMatching(isNull(discrepancies.parcelId)),
    })
    .from(discrepancies)
    .where(where);
  const rows = await tx
    .select(row)
    .from(discrepancies)
    .leftJoin(
      consignments,
      and(
        eq(consignments.id, discrepancies.consignmentId),
        eq(consignments.companyId, discrepancies.companyId),
      ),
    )
    .leftJoin(
      parcels,
      and(eq(parcels.id, discrepancies.parcelId), eq(parcels.companyId, discrepancies.companyId)),
    )
    .where(where)
    .orderBy(asc(discrepancies.createdAt), asc(discrepancies.id))
    .limit(limit)
    .offset(offset);

  return { totals: totals!, rows, columns: Object.keys(row) as (keyof typeof row)[] };
}
