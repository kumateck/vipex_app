import { and, asc, count, eq, gte, isNotNull, isNull, lt, ne, sql } from 'drizzle-orm';
import { parcels, payments } from '@/db/schemas';
import { PaymentMethod } from '@/db/schemas/enums';
import type { EvidenceTransaction } from './register';
import type { EvidenceScope } from './scope';

const received = and(isNull(payments.voidedAt), ne(payments.method, PaymentMethod.CREDIT))!;
const credit = and(isNull(payments.voidedAt), eq(payments.method, PaymentMethod.CREDIT))!;
const voided = isNotNull(payments.voidedAt);
const paymentStatus = { received, credit, voided };

const payment = {
  paymentId: payments.id,
  parcelId: payments.parcelId,
  bookingCode: parcels.bookingCode,
  parcelDeleted: parcels.isDeleted,
  receiptNo: payments.receiptNo,
  receivedAt: payments.receivedAt,
  branchId: payments.branchId,
  cashierUserId: payments.cashierUserId,
  cashierType: payments.cashierType,
  payer: payments.payer,
  component: payments.component,
  method: payments.method,
  grossAmountPsw: payments.grossAmountPsw,
  netAmountPsw: payments.netAmountPsw,
  taxTotalPsw: payments.taxTotalPsw,
  vatPsw: payments.vatPsw,
  getfundPsw: payments.getfundPsw,
  nhilPsw: payments.nhilPsw,
  covidPsw: payments.covidPsw,
  voidedAt: payments.voidedAt,
  voidedBy: payments.voidedBy,
  voidReason: payments.voidReason,
};

export async function listPaymentEvidence(
  tx: EvidenceTransaction,
  scope: EvidenceScope,
  filters: { status?: keyof typeof paymentStatus; parcelId?: string },
  limit: number,
  offset: number,
) {
  const where = and(
    eq(payments.companyId, scope.companyId),
    gte(payments.receivedAt, scope.start),
    lt(payments.receivedAt, scope.end),
    scope.branchId ? eq(payments.branchId, scope.branchId) : undefined,
    filters.parcelId ? eq(payments.parcelId, filters.parcelId) : undefined,
    filters.status ? paymentStatus[filters.status] : undefined,
  );
  const [totals] = await tx
    .select({
      totalRecords: count(),
      receivedGrossPsw:
        sql<number>`coalesce(sum(${payments.grossAmountPsw}) filter (where ${received}), 0)`.mapWith(
          Number,
        ),
      receivedNetPsw:
        sql<number>`coalesce(sum(${payments.netAmountPsw}) filter (where ${received}), 0)`.mapWith(
          Number,
        ),
      receivedTaxPsw:
        sql<number>`coalesce(sum(${payments.taxTotalPsw}) filter (where ${received}), 0)`.mapWith(
          Number,
        ),
      creditGrossPsw:
        sql<number>`coalesce(sum(${payments.grossAmountPsw}) filter (where ${credit}), 0)`.mapWith(
          Number,
        ),
      voidedGrossPsw:
        sql<number>`coalesce(sum(${payments.grossAmountPsw}) filter (where ${voided}), 0)`.mapWith(
          Number,
        ),
    })
    .from(payments)
    .where(where);
  const rows = await tx
    .select(payment)
    .from(payments)
    .leftJoin(
      parcels,
      and(eq(parcels.id, payments.parcelId), eq(parcels.companyId, payments.companyId)),
    )
    .where(where)
    .orderBy(asc(payments.receivedAt), asc(payments.id))
    .limit(limit)
    .offset(offset);

  return { totals: totals!, rows, columns: Object.keys(payment) as (keyof typeof payment)[] };
}
