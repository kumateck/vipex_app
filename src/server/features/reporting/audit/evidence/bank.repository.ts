import { and, asc, count, eq, gte, lt, sql } from 'drizzle-orm';
import {
  reconciliationBankSettlements as bank,
  ReconciliationSettlementStatus,
} from '@/db/schemas';
import type { EvidenceTransaction } from './register';
import type { EvidenceScope } from './scope';

const hasException = sql<boolean>`(${bank.status} <> ${ReconciliationSettlementStatus.APPROVED}
  or ${bank.variancePsw} <> 0 or ${bank.expectedAmountPsw} <> ${bank.bankedAmountPsw}
  or nullif(trim(coalesce(${bank.bankReference}, '')), '') is null)`;
const settlement = {
  settlementId: bank.id,
  settlementNo: bank.settlementNo,
  settlementDate: bank.settlementDate,
  branchId: bank.branchId,
  bankReference: bank.bankReference,
  expectedAmountPsw: bank.expectedAmountPsw,
  bankedAmountPsw: bank.bankedAmountPsw,
  variancePsw: bank.variancePsw,
  status: bank.status,
  hasException,
  submittedByUserId: bank.submittedByUserId,
  approvedByUserId: bank.approvedByUserId,
  rejectedByUserId: bank.rejectedByUserId,
  rejectionReason: bank.rejectionReason,
  approvedAt: bank.approvedAt,
  rejectedAt: bank.rejectedAt,
};

export async function listBankEvidence(
  tx: EvidenceTransaction,
  scope: EvidenceScope,
  exceptionsOnly: boolean,
  limit: number,
  offset: number,
) {
  const where = and(
    eq(bank.companyId, scope.companyId),
    gte(bank.settlementDate, scope.start),
    lt(bank.settlementDate, scope.end),
    scope.branchId ? eq(bank.branchId, scope.branchId) : undefined,
    exceptionsOnly ? hasException : undefined,
  );
  const [totals] = await tx
    .select({
      totalRecords: count(),
      exceptions: sql<number>`count(*) filter (where ${hasException})`.mapWith(Number),
      expectedAmountPsw: sql<number>`coalesce(sum(${bank.expectedAmountPsw}), 0)`.mapWith(Number),
      bankedAmountPsw: sql<number>`coalesce(sum(${bank.bankedAmountPsw}), 0)`.mapWith(Number),
      variancePsw: sql<number>`coalesce(sum(${bank.variancePsw}), 0)`.mapWith(Number),
    })
    .from(bank)
    .where(where);
  const rows = await tx
    .select(settlement)
    .from(bank)
    .where(where)
    .orderBy(asc(bank.settlementDate), asc(bank.id))
    .limit(limit)
    .offset(offset);

  return { totals: totals!, rows, columns: Object.keys(settlement) as (keyof typeof settlement)[] };
}
