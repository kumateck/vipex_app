import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { db, closeSql } from '@/db/config';
import { branches, users, parcels, deliveries, payments } from '@/db/schemas';
import { CashierType, PaymentComponent, UserStatus, UserType } from '@/db/schemas/enums';
import { listDeliveryOptionsRepo } from '@/server/features/reporting/repository';
import { getDeliveryPerformanceReportSvc } from '@/server/features/reporting/service';
import { createIsolatedSchemaFixture } from '../utils/isolated-schema-fixture';

const day = '2026-12-12';
const scope = { companyId: 'company', branchId: null };
const report = (filters: {
  branchId?: string;
  riderUserId?: string;
  deliveryCashierUserId?: string;
}) => getDeliveryPerformanceReportSvc({ ...scope, from: day, to: day, ...filters });

describe.skipIf(process.env.DELIVERY_REPORT_TEST !== '1')('Delivery Performance', () => {
  let fixture: Awaited<ReturnType<typeof createIsolatedSchemaFixture>>;
  beforeAll(async () => {
    fixture = await createIsolatedSchemaFixture('vipex_delivery_test');
    const companyId = scope.companyId;
    await db.insert(branches).values(
      ['east', 'west', 'foreign', 'deleted'].map((id) => ({
        id,
        name: id,
        companyId: id === 'foreign' ? 'other' : companyId,
        createdBy: 'admin',
        isDeleted: id === 'deleted',
      })),
    );
    const person = (
      id: string,
      userType: UserType,
      cashierType: CashierType | null = null,
      branchId = 'east',
      status = UserStatus.ACTIVE,
    ) => ({
      id,
      fullname: id,
      userType,
      cashierType,
      branchId,
      status,
      roleId: 'role',
      createdBy: 'admin',
      companyId: branchId === 'foreign' ? 'other' : companyId,
      telephone: id,
      email: id + '@example.test',
    });
    await db
      .insert(users)
      .values([
        person('rider', UserType.RIDER),
        person('west-rider', UserType.RIDER, null, 'west'),
        person('invited', UserType.RIDER, null, 'east', UserStatus.INVITED),
        person('foreign', UserType.RIDER, null, 'foreign'),
        person('deleted', UserType.RIDER, null, 'deleted'),
        person('staff', UserType.STAFF),
        person('cashier', UserType.CASHIER, CashierType.DELIVERY),
        person('sender', UserType.CASHIER, CashierType.SENDING),
        person('full', UserType.CASHIER, CashierType.FULL),
        person('inactive', UserType.CASHIER, CashierType.DELIVERY, 'east', UserStatus.INACTIVE),
      ]);
    const records = [
      ['done', 'DELIVERED_AT_HOME', 'cashier'],
      ['pending', 'RIDER_GIVEN_PARCEL_TO_CUSTOMER', 'rider'],
      ['out', 'DISPATCHED', null],
      ['old', 'DELIVERED', null],
    ] as const;
    await db.insert(parcels).values(
      records.map(([id]) => ({
        id,
        companyId,
        sourceId: 'west',
        destinationId: 'east',
        bookingId: id,
        bookingCode: id,
        trackingCode: id,
        senderId: 'sender',
        receiverId: 'receiver',
        parcelDetails: 'box',
        parcelContent: 'food',
      })),
    );
    await db.insert(deliveries).values(
      records.map(([id, status, confirmedBy]) => ({
        id,
        parcelId: id,
        status,
        confirmedBy,
        createdBy: 'admin',
        chargePsw: 500,
        mode: 1,
        riderUserId: 'rider',
        createdAt: new Date(day + 'T12:00:00Z'),
        deliveredAt: status.startsWith('DELIVERED') ? new Date(day + 'T14:00:00Z') : null,
      })),
    );
    const payment = {
      companyId,
      branchId: 'east',
      parcelId: 'old',
      cashierType: CashierType.DELIVERY,
      cashierUserId: 'cashier',
      grossAmountPsw: 500,
      netAmountPsw: 500,
      vatPsw: 0,
      getfundPsw: 0,
      nhilPsw: 0,
      covidPsw: 0,
      taxTotalPsw: 0,
    };
    await db.insert(payments).values([
      { ...payment, component: PaymentComponent.PRINCIPAL },
      { ...payment, component: PaymentComponent.DELIVERY_FEE },
      {
        ...payment,
        component: PaymentComponent.DELIVERY_FEE,
        voidedAt: new Date(),
        cashierUserId: 'inactive',
        receivedAt: new Date('2030-01-01'),
      },
    ]);
  });
  afterAll(async () => {
    await fixture?.cleanup();
    await closeSql();
  });

  test('options exclude unrelated accounts, other companies, inactive users and deleted branches', async () => {
    const options = await listDeliveryOptionsRepo(scope);
    expect(options.branches.map((row) => row.id)).toEqual(['east', 'west']);
    expect(options.riders.map((row) => row.id)).toEqual(['rider', 'west-rider']);
    expect(options.deliveryCashiers).toEqual([
      { id: 'cashier', name: 'cashier', branchId: 'east' },
    ]);
    expect(
      (await listDeliveryOptionsRepo({ ...scope, branchId: 'west' })).deliveryCashiers,
    ).toEqual([]);
  });
  test('rider includes pending and dispatched deliveries without treating the rider as cashier', async () => {
    const result = await report({ riderUserId: 'rider' });
    expect(result.totals).toMatchObject({ deliveries: 4, delivered: 2, outForDelivery: 1 });
    expect(result.rows.find((row) => row.deliveryId === 'pending')?.deliveryCashierName).toBeNull();
    expect((await report({ deliveryCashierUserId: 'rider' })).rows).toEqual([]);
  });
  test('cashier includes each completed delivery once and intersects with rider and destination', async () => {
    const filters = { deliveryCashierUserId: 'cashier' };
    expect((await report(filters)).totals).toMatchObject({ deliveries: 2, deliveryFeesPsw: 1000 });
    const result = await report({ ...filters, riderUserId: 'rider', branchId: 'east' });
    expect(result.rows.map((row) => row.deliveryId).sort()).toEqual(['done', 'old']);
    expect(result.rows.every((row) => row.deliveryCashierName === 'cashier')).toBe(true);
    expect((await report({ ...filters, branchId: 'west' })).rows).toEqual([]);
    expect((await report({ ...filters, riderUserId: 'west-rider' })).rows).toEqual([]);
  });
});
