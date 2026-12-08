import { and, asc, count, eq, gte, isNotNull, lt, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { chartOfAccounts, journalBatches, journalEntries, journalLines } from '@/db/schemas';
import type { EvidenceTransaction } from './register';
import type { EvidenceScope } from './scope';

const branchId = sql<string | null>`coalesce(${journalLines.branchId}, ${journalEntries.branchId})`;
const account = {
  accountId: sql<string>`${chartOfAccounts.id}`.as('accountId'),
  accountCode: chartOfAccounts.code,
  accountName: chartOfAccounts.name,
  accountClass: chartOfAccounts.accountClass,
};
const line = {
  lineId: sql<string>`${journalLines.id}`.as('lineId'),
  entryId: sql<string>`${journalEntries.id}`.as('entryId'),
  batchId: sql<string>`${journalBatches.id}`.as('batchId'),
  entryDate: journalEntries.entryDate,
  postedAt: journalBatches.postedAt,
  sourceType: journalEntries.sourceType,
  sourceId: journalEntries.sourceId,
  branchId: branchId.as('ledger_branch_id'),
  locationId: sql<
    string | null
  >`coalesce(${journalLines.locationId}, ${journalEntries.locationId})`.as('ledger_location_id'),
  lineDescription: journalLines.description,
  memo: journalEntries.memo,
  ...account,
  debitPsw: journalLines.debitPsw,
  creditPsw: journalLines.creditPsw,
  approvedByUserId: journalEntries.approvedByUserId,
  postedByUserId: sql<string | null>`${journalBatches.postedBy}`.as('postedByUserId'),
};

function postedLedger(executor: EvidenceTransaction | typeof db, scope: EvidenceScope) {
  return executor
    .select(line)
    .from(journalLines)
    .innerJoin(
      journalEntries,
      and(
        eq(journalEntries.id, journalLines.entryId),
        eq(journalEntries.companyId, journalLines.companyId),
      ),
    )
    .innerJoin(
      journalBatches,
      and(
        eq(journalBatches.id, journalEntries.batchId),
        eq(journalBatches.companyId, journalLines.companyId),
      ),
    )
    .innerJoin(
      chartOfAccounts,
      and(
        eq(chartOfAccounts.id, journalLines.accountId),
        eq(chartOfAccounts.companyId, journalLines.companyId),
      ),
    )
    .where(
      and(
        eq(journalLines.companyId, scope.companyId),
        isNotNull(journalBatches.postedAt),
        lt(journalEntries.entryDate, scope.end),
        scope.branchId ? eq(branchId, scope.branchId) : undefined,
      ),
    )
    .as('posted_ledger');
}

export function listTrialBalance(scope: EvidenceScope) {
  const ledger = postedLedger(db, scope);
  const start = scope.start.toISOString();
  return db
    .select({
      accountId: ledger.accountId,
      accountCode: ledger.accountCode,
      accountName: ledger.accountName,
      accountClass: ledger.accountClass,
      openingNetDebitPsw: sql<number>`coalesce(sum(${ledger.debitPsw} - ${ledger.creditPsw})
        filter (where ${ledger.entryDate} < ${start}), 0)`.mapWith(Number),
      periodDebitPsw: sql<number>`coalesce(sum(${ledger.debitPsw})
        filter (where ${ledger.entryDate} >= ${start}), 0)`.mapWith(Number),
      periodCreditPsw: sql<number>`coalesce(sum(${ledger.creditPsw})
        filter (where ${ledger.entryDate} >= ${start}), 0)`.mapWith(Number),
    })
    .from(ledger)
    .groupBy(ledger.accountId, ledger.accountCode, ledger.accountName, ledger.accountClass)
    .orderBy(asc(ledger.accountCode), asc(ledger.accountId));
}

export async function listLedgerEvidence(
  tx: EvidenceTransaction,
  scope: EvidenceScope,
  filters: { accountId?: string; entryId?: string; sourceType?: number; sourceId?: string },
  limit: number,
  offset: number,
) {
  const ledger = postedLedger(tx, scope);
  const where = and(
    gte(ledger.entryDate, scope.start),
    filters.accountId ? eq(ledger.accountId, filters.accountId) : undefined,
    filters.entryId ? eq(ledger.entryId, filters.entryId) : undefined,
    filters.sourceType === undefined ? undefined : eq(ledger.sourceType, filters.sourceType),
    filters.sourceId ? eq(ledger.sourceId, filters.sourceId) : undefined,
  );
  const [totals] = await tx
    .select({
      totalRecords: count(),
      debitPsw: sql<number>`coalesce(sum(${ledger.debitPsw}), 0)`.mapWith(Number),
      creditPsw: sql<number>`coalesce(sum(${ledger.creditPsw}), 0)`.mapWith(Number),
    })
    .from(ledger)
    .where(where);
  const rows = await tx
    .select()
    .from(ledger)
    .where(where)
    .orderBy(asc(ledger.entryDate), asc(ledger.entryId), asc(ledger.lineId))
    .limit(limit)
    .offset(offset);

  return { totals: totals!, rows, columns: Object.keys(line) as (keyof typeof line)[] };
}
