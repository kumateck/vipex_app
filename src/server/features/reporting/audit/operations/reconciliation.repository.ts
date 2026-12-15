import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';
import {
  branches,
  cashierSessions,
  parcelReconciliationCases as cases,
  parcels,
} from '@/db/schemas';
import { ParcelReconciliationCaseStatus as Status } from '@/db/schemas/enums';
import type { EvidenceTransaction } from '../evidence/register';
import type { EvidenceScope } from '../evidence/scope';
import { atEitherBranch, countMatching, withinEvidencePeriod } from './conditions';

const open = inArray(cases.status, [Status.REQUESTED, Status.APPROVED]);
const row = {
  caseId: cases.id,
  parcelId: cases.parcelId,
  bookingCode: parcels.bookingCode,
  trackingCode: parcels.trackingCode,
  sourceBranchId: parcels.sourceId,
  destinationBranchId: parcels.destinationId,
  cashierSessionId: cases.cashierSessionId,
  cashierUserId: sql<
    string | null
  >`case when ${branches.id} is not null then ${cashierSessions.cashierId} end`,
  caseType: cases.caseType,
  actionType: cases.actionType,
  status: cases.status,
  requestedAt: cases.requestedAt,
  requestedByUserId: cases.requestedBy,
  approvedAt: cases.approvedAt,
  approvedByUserId: cases.approvedBy,
  executedAt: cases.executedAt,
  executedByUserId: cases.executedBy,
  effectiveAt: cases.effectiveAt,
  originalChargePsw: cases.originalChargePsw,
  proposedChargePsw: cases.proposedChargePsw,
  originalPlannedToBePaidPsw: cases.originalPlannedToBePaidPsw,
  proposedPlannedToBePaidPsw: cases.proposedPlannedToBePaidPsw,
  voidedPaymentCount: cases.voidedPaymentCount,
};

export async function listReconciliationCases(
  tx: EvidenceTransaction,
  scope: EvidenceScope,
  filters: { openOnly?: boolean; parcelId?: string },
  limit: number,
  offset: number,
) {
  const where = and(
    eq(cases.companyId, scope.companyId),
    atEitherBranch(scope, parcels.sourceId, parcels.destinationId),
    withinEvidencePeriod(cases.requestedAt, scope),
    filters.openOnly ? open : undefined,
    filters.parcelId ? eq(cases.parcelId, filters.parcelId) : undefined,
  );
  const parcel = and(eq(parcels.id, cases.parcelId), eq(parcels.companyId, cases.companyId));
  const [totals] = await tx
    .select({
      totalRecords: count(),
      open: countMatching(open),
      executed: countMatching(eq(cases.status, Status.EXECUTED)),
      rejected: countMatching(eq(cases.status, Status.REJECTED)),
      voidedPayments: sql<number>`coalesce(sum(${cases.voidedPaymentCount}), 0)`.mapWith(Number),
    })
    .from(cases)
    .innerJoin(parcels, parcel)
    .where(where);
  const rows = await tx
    .select(row)
    .from(cases)
    .innerJoin(parcels, parcel)
    .leftJoin(cashierSessions, eq(cashierSessions.id, cases.cashierSessionId))
    .leftJoin(
      branches,
      and(eq(branches.id, cashierSessions.branchId), eq(branches.companyId, cases.companyId)),
    )
    .where(where)
    .orderBy(asc(cases.requestedAt), asc(cases.id))
    .limit(limit)
    .offset(offset);

  return { totals: totals!, rows, columns: Object.keys(row) as (keyof typeof row)[] };
}
