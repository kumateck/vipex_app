import { and, asc, count, eq, gte, lt, sql } from 'drizzle-orm';
import { dailyCashConfirmations as cash } from '@/db/schemas';
import { CashConfirmationStatus } from '@/db/schemas/enums';
import type { EvidenceTransaction } from './register';
import type { EvidenceScope } from './scope';

const amounts = {
  expectedCashPsw: cash.expectedCashPsw,
  countedCashPsw: cash.countedCashPsw,
  expectedMtnPsw: cash.expectedMtnPsw,
  countedMtnPsw: cash.countedMtnPsw,
  expectedTelecelPsw: cash.expectedTelecelPsw,
  countedTelecelPsw: cash.countedTelecelPsw,
  expectedAirtelPsw: cash.expectedAirtelPsw,
  countedAirtelPsw: cash.countedAirtelPsw,
  shortagePsw: cash.shortagePsw,
  overagePsw: cash.overagePsw,
};

const expectedPsw = sql`${cash.expectedCashPsw} + ${cash.expectedMtnPsw} +
  ${cash.expectedTelecelPsw} + ${cash.expectedAirtelPsw}`;
const countedPsw = sql`${cash.countedCashPsw} + ${cash.countedMtnPsw} +
  ${cash.countedTelecelPsw} + ${cash.countedAirtelPsw}`;
const hasException = sql<boolean>`(${cash.status} <> ${CashConfirmationStatus.POSTED}
  or ${cash.journalEntryId} is null or ${cash.shortagePsw} <> 0 or ${cash.overagePsw} <> 0
  or ${cash.expectedCashPsw} <> ${cash.countedCashPsw}
  or ${cash.expectedMtnPsw} <> ${cash.countedMtnPsw}
  or ${cash.expectedTelecelPsw} <> ${cash.countedTelecelPsw}
  or ${cash.expectedAirtelPsw} <> ${cash.countedAirtelPsw})`;

const confirmation = {
  confirmationId: cash.id,
  confirmationDate: cash.confirmationDate,
  branchId: cash.branchId,
  locationId: cash.locationId,
  cashierUserId: cash.cashierUserId,
  accountantUserId: cash.accountantUserId,
  ...amounts,
  status: cash.status,
  hasException,
  journalEntryId: cash.journalEntryId,
  journalLinked: sql<boolean>`${cash.journalEntryId} is not null`,
  confirmedAt: cash.confirmedAt,
  postedAt: cash.postedAt,
};

export async function listCashEvidence(
  tx: EvidenceTransaction,
  scope: EvidenceScope,
  exceptionsOnly: boolean,
  limit: number,
  offset: number,
) {
  const where = and(
    eq(cash.companyId, scope.companyId),
    gte(cash.confirmationDate, scope.start),
    lt(cash.confirmationDate, scope.end),
    scope.branchId ? eq(cash.branchId, scope.branchId) : undefined,
    exceptionsOnly ? hasException : undefined,
  );
  const [totals] = await tx
    .select({
      totalRecords: count(),
      exceptions: sql<number>`count(*) filter (where ${hasException})`.mapWith(Number),
      expectedPsw: sql<number>`coalesce(sum(${expectedPsw}), 0)`.mapWith(Number),
      countedPsw: sql<number>`coalesce(sum(${countedPsw}), 0)`.mapWith(Number),
      shortagePsw: sql<number>`coalesce(sum(${cash.shortagePsw}), 0)`.mapWith(Number),
      overagePsw: sql<number>`coalesce(sum(${cash.overagePsw}), 0)`.mapWith(Number),
    })
    .from(cash)
    .where(where);
  const rows = await tx
    .select(confirmation)
    .from(cash)
    .where(where)
    .orderBy(asc(cash.confirmationDate), asc(cash.id))
    .limit(limit)
    .offset(offset);

  return {
    totals: totals!,
    rows,
    columns: Object.keys(confirmation) as (keyof typeof confirmation)[],
  };
}
