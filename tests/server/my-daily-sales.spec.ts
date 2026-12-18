import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { db, closeSql } from '@/db/config';
import { payments, customerCreditTransactions, CustomerCreditSourceType } from '@/db/schemas';
import { CashierType, PaymentComponent, PaymentMethod, Payer } from '@/db/schemas/enums';
import { getMyDailySales } from '@/server/features/cashiers/my-daily-sales';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  createCashierSessionAttributionFixture,
  REPORT_DATE,
} from '../utils/cashier-session-attribution-fixture';

const cashier = {
  sub: 'cashier-a',
  email: 'a@example.test',
  branchId: 'source',
  companyId: 'company',
  cashierType: CashierType.SENDING,
  permissions: [PermissionKeys.CanReadCashierSessions],
};

describe('my daily sales scope', () => {
  test('requires cashier identity, permission, company and branch', async () => {
    for (const patch of [
      { cashierType: null },
      { sub: '' },
      { permissions: [PermissionKeys.CanReadAccounting] },
      { companyId: null },
      { branchId: null },
    ]) {
      await expect(getMyDailySales({ ...cashier, ...patch }, REPORT_DATE)).rejects.toMatchObject({
        status: 403,
      });
    }
  });

  test('rejects impossible dates', async () => {
    await expect(getMyDailySales(cashier, '2026-02-30')).rejects.toMatchObject({ status: 400 });
  });
});

describe.skipIf(process.env.CASHIER_ATTRIBUTION_TEST !== '1')(
  'daily payments in PostgreSQL',
  () => {
    let fixture: Awaited<ReturnType<typeof createCashierSessionAttributionFixture>>;
    beforeAll(async () => {
      fixture = await createCashierSessionAttributionFixture();
    });
    afterAll(async () => {
      await fixture?.cleanup();
      await closeSql();
    });
    test('keeps each payment across shifts and modules and excludes voids from every total', async () => {
      const parcel = await fixture.parcel();
      const base = {
        parcelId: parcel.id,
        companyId: cashier.companyId,
        branchId: cashier.branchId,
        cashierUserId: cashier.sub,
        receivedAt: new Date(REPORT_DATE + 'T00:00:00Z'),
        grossAmountPsw: 1200,
        netAmountPsw: 1000,
        taxTotalPsw: 200,
        vatPsw: 200,
        getfundPsw: 0,
        nhilPsw: 0,
        covidPsw: 0,
      };
      const delivery = { ...base, cashierType: CashierType.DELIVERY, payer: Payer.RECIPIENT };
      await db.insert(payments).values([
        { ...base, id: 'a', cashierType: CashierType.SENDING },
        { ...delivery, id: 'c', component: PaymentComponent.DELIVERY_FEE },
        { ...delivery, id: 'b', component: PaymentComponent.PRINCIPAL },
        {
          ...base,
          id: 'd',
          cashierType: CashierType.FULL,
          method: PaymentMethod.CREDIT,
          voidedAt: base.receivedAt,
        },
        {
          ...base,
          id: 'e',
          cashierType: CashierType.TOBEPAID,
          method: PaymentMethod.MTN,
          receivedAt: new Date(REPORT_DATE + 'T23:59:59.999Z'),
        },
        { ...base, id: 'previous', receivedAt: new Date('2026-10-19T23:59:59.999Z') },
        { ...base, id: 'next', receivedAt: new Date('2026-10-21T00:00:00Z') },
        {
          ...base,
          id: 'storage',
          component: PaymentComponent.OTHER,
          notes: 'STORAGE_CHARGE: special',
          receivedAt: new Date('2026-10-24T09:00:00Z'),
        },
        {
          ...base,
          id: 'return',
          component: PaymentComponent.OTHER,
          notes: 'RETURN_TO_SENDER_CHARGE',
          receivedAt: new Date('2026-10-24T09:01:00Z'),
        },
        { ...base, id: 'other-user', cashierUserId: 'cashier-b' },
        { ...base, id: 'other-branch', branchId: 'destination' },
        { ...base, id: 'other-company', companyId: 'another' },
      ]);
      const report = await getMyDailySales(cashier, REPORT_DATE);
      expect(report.transactions.map((row) => row.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
      expect(report.transactions[0]).toMatchObject({
        source: 'Source',
        destination: 'Destination',
      });
      expect(report.transactions[3]?.voidedAt).toBe(base.receivedAt.toISOString());
      expect(report.totals).toEqual({
        creditPsw: 0,
        posted: 4,
        voided: 1,
        grossPsw: 4800,
        taxPsw: 800,
        netPsw: 4000,
      });
      expect(report.byMethod).toMatchObject([
        { method: PaymentMethod.CASH, payments: 3, grossPsw: 3600 },
        { method: PaymentMethod.MTN, payments: 1, grossPsw: 1200 },
      ]);
      expect(
        (await getMyDailySales(cashier, '2026-10-21')).transactions.map((row) => row.id),
      ).toEqual(['next']);
      const fees = await getMyDailySales(cashier, '2026-10-24');
      expect(fees.transactions).toMatchObject([
        { id: 'storage', chargeLabel: 'Storage fee' },
        { id: 'return', chargeLabel: 'Return fee' },
      ]);
      expect(fees.transactions[0]).not.toHaveProperty('notes');
    });

    test('lists only the cashier’s own parcel credit charges separately from payments', async () => {
      const parcel = await fixture.parcel();
      const charge = {
        createdBy: cashier.sub,
        companyId: cashier.companyId,
        customerId: 'sender',
        sourceType: CustomerCreditSourceType.PARCEL,
        referenceId: parcel.id,
        signedAmountPsw: 8500,
        createdAt: new Date('2026-10-23T12:00:00Z'),
      };
      await db
        .insert(customerCreditTransactions)
        .values([charge, { ...charge, createdBy: 'cashier-b' }, { ...charge, companyId: 'other' }]);
      const report = await getMyDailySales(cashier, '2026-10-23');
      expect(report.transactions).toHaveLength(1);
      expect(report.transactions[0]).toMatchObject({ kind: 'credit', grossAmountPsw: 8500 });
      expect(report.byMethod).toEqual([]);
      expect(report.totals).toMatchObject({ creditPsw: 8500, posted: 0, grossPsw: 0 });
      expect(
        (await getMyDailySales({ ...cashier, branchId: 'destination' }, '2026-10-23')).transactions,
      ).toEqual([]);
    });

    test('shift-report permission also supports a zero-sales day', async () => {
      const report = await getMyDailySales(
        { ...cashier, permissions: [PermissionKeys.CanViewReportCashierShifts] },
        '2026-10-22',
      );
      expect(report.transactions).toEqual([]);
      expect(report.byMethod).toEqual([]);
      expect(report.totals).toEqual({
        creditPsw: 0,
        posted: 0,
        voided: 0,
        grossPsw: 0,
        taxPsw: 0,
        netPsw: 0,
      });
    });
  },
);
