import { afterAll, describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import { createId } from '@paralleldrive/cuid2';
import { and, eq } from 'drizzle-orm';
import { db, closeSql } from '@/db/config';
import {
  auditLogs,
  bookings,
  branches,
  companies,
  customers,
  customerCreditTransactions,
  parcels,
  parcelReceiverOtps,
  roles,
  users,
} from '@/db/schemas';
import {
  findBookingCustomersByPhone,
  findMergeCustomers,
  mergeCustomersForBooking,
} from '@/server/features/customers/booking-merge';
import { customerBookingMergeRoutes } from '@/server/features/customers/customer-routes/customer-booking-merge.routes';
import { listParcelsRepo } from '@/server/features/shipments/parcels.repository';
import { getActiveParcelReceiverOtpRepo } from '@/server/features/parcel-receiver-otp/repository';
import { PermissionKeys } from '@/shared/permissions/constants';
import { hasRequiredPermissionForPath } from '@/shared/permissions/path-access';

test('future booking merge page has a dedicated permission and API requires authentication', async () => {
  expect(
    hasRequiredPermissionForPath('/customers/booking-merge', [PermissionKeys.CanUpdateCustomers]),
  ).toBe(false);
  expect(
    hasRequiredPermissionForPath('/customers/booking-merge', [PermissionKeys.CanMergeCustomers]),
  ).toBe(true);
  const app = new Elysia().use(customerBookingMergeRoutes);
  const response = await app.handle(
    new Request('http://localhost/booking-merges/customers?telephone=0550000011'),
  );
  expect(response.status).toBe(401);
});

describe.skipIf(process.env.CUSTOMER_BOOKING_MERGE_TEST !== '1')(
  'customer booking merge persistence',
  () => {
    afterAll(closeSql);

    test('routes both phones to the existing business, preserving earlier parcels, pickup and credit', async () => {
      const url = new URL(process.env.TEST_DATABASE_URL!);
      if (
        !['localhost', '127.0.0.1'].includes(url.hostname) ||
        url.pathname !== '/vipex_customer_booking_merges_test'
      ) {
        throw new Error('Use the isolated, migrated vipex_customer_booking_merges_test database');
      }
      const [companyId, branchId, roleId, actorId, sourceId, targetId, otherId, bookingId] =
        Array.from({ length: 8 }, () => createId()) as [
          string,
          string,
          string,
          string,
          string,
          string,
          string,
          string,
        ];
      const original = '0240000011';
      const primary = '0550000011';
      await db.insert(companies).values({
        id: companyId,
        createdBy: actorId,
        name: companyId,
        type: 'test',
        code: companyId,
      });
      await db
        .insert(branches)
        .values({ id: branchId, companyId, createdBy: actorId, name: branchId });
      await db.insert(roles).values({ id: roleId, companyId, createdBy: actorId, name: roleId });
      await db.insert(users).values({
        id: actorId,
        companyId,
        roleId,
        branchId,
        createdBy: actorId,
        fullname: 'Officer',
        telephone: '0540000011',
        email: `${actorId}@example.test`,
      });
      await db.insert(customers).values([
        { id: sourceId, companyId, createdBy: actorId, fullname: 'Individual', telephone: primary },
        {
          id: targetId,
          companyId,
          createdBy: actorId,
          fullname: 'Existing business',
          telephone: original,
          customerType: 1,
        },
        {
          id: otherId,
          companyId,
          createdBy: actorId,
          fullname: 'Third customer',
          telephone2: primary,
        },
      ]);
      await db
        .insert(bookings)
        .values({ id: bookingId, companyId, sourceId: branchId, createdBy: actorId });
      const newParcel = (receiverId: string, id = createId()) =>
        db.insert(parcels).values({
          companyId,
          id,
          sourceId: branchId,
          destinationId: branchId,
          bookingId,
          createdBy: actorId,
          bookingCode: id,
          trackingCode: id,
          senderId: receiverId,
          receiverId,
          parcelDetails: 'Box',
          parcelContent: 'Test parcel',
        });
      const oldSource = createId();
      const oldTarget = createId();
      await newParcel(sourceId, oldSource);
      await newParcel(targetId, oldTarget);
      await db.insert(customerCreditTransactions).values({
        companyId,
        customerId: sourceId,
        signedAmountPsw: 1500,
        createdBy: actorId,
      });
      const createOtp = (parcelId: string, phone: string) =>
        db.insert(parcelReceiverOtps).values({
          parcelId,
          phone,
          companyId,
          branchId,
          targetReceiver: 'main',
          otpHash: 'test',
          expiresAt: new Date(Date.now() + 60000),
          createdBy: actorId,
        });
      await createOtp(oldTarget, original);
      const [source] = (await findMergeCustomers(companyId, primary)).filter(
        (row) => row.id === sourceId,
      );
      const [target] = await findMergeCustomers(companyId, original);
      const input = {
        sourceId,
        targetId,
        sourceVersion: source!.version,
        targetVersion: target!.version,
        telephone: primary,
        telephone2: original,
        reason: 'Customer requested a booking contact change',
      };
      await expect(mergeCustomersForBooking(companyId, actorId, input)).rejects.toMatchObject({
        status: 409,
      });
      await db.update(customers).set({ isDeleted: true }).where(eq(customers.id, otherId));
      await expect(
        mergeCustomersForBooking(companyId, actorId, { ...input, targetVersion: 'stale' }),
      ).rejects.toMatchObject({ status: 409 });

      const racingSaves = await Promise.allSettled([
        mergeCustomersForBooking(companyId, actorId, input),
        mergeCustomersForBooking(companyId, actorId, input),
      ]);
      expect(racingSaves.filter((save) => save.status === 'fulfilled')).toEqual([
        {
          status: 'fulfilled',
          value: {
            targetId,
            fullname: 'Existing business',
            telephone: primary,
            telephone2: original,
          },
        },
      ]);
      expect(racingSaves.filter((save) => save.status === 'rejected')).toMatchObject([
        { status: 'rejected', reason: { status: 409 } },
      ]);
      for (const phone of [primary, original]) {
        expect(await findBookingCustomersByPhone(companyId, [phone])).toMatchObject([
          { id: targetId, telephone: primary, telephone2: original },
        ]);
      }
      await expect(newParcel(sourceId).execute()).rejects.toMatchObject({
        cause: { constraint_name: 'parcel_booking_customer_merged' },
      });
      const after = createId();
      await newParcel(targetId, after);
      await createOtp(after, primary);
      expect(await getActiveParcelReceiverOtpRepo(oldTarget, 'main')).toMatchObject({
        phone: original,
      });
      expect(await getActiveParcelReceiverOtpRepo(after, 'main')).toMatchObject({ phone: primary });
      const list = await listParcelsRepo({
        companyId,
        ids: [oldSource, oldTarget, after],
        limit: 10,
        offset: 0,
      });
      const byId = new Map(list.data.map((row) => [row.id, row]));
      expect(byId.get(oldSource)).toMatchObject({
        receiverId: sourceId,
        receiverPhone: primary,
        receiverPhone2: null,
      });
      expect(byId.get(oldTarget)).toMatchObject({
        receiverId: targetId,
        receiverPhone: original,
        receiverPhone2: null,
      });
      expect(byId.get(after)).toMatchObject({
        receiverId: targetId,
        receiverPhone: primary,
        receiverPhone2: original,
      });
      const searched = await listParcelsRepo({ companyId, search: primary, limit: 10, offset: 0 });
      expect(new Set(searched.data.map((row) => row.id))).toEqual(new Set([oldSource, after]));
      const credit = await db
        .select()
        .from(customerCreditTransactions)
        .where(eq(customerCreditTransactions.companyId, companyId));
      expect(credit).toMatchObject([{ customerId: sourceId, signedAmountPsw: 1500 }]);
      const audits = await db
        .select()
        .from(auditLogs)
        .where(
          and(eq(auditLogs.companyId, companyId), eq(auditLogs.action, 'CUSTOMER_BOOKING_MERGED')),
        );
      expect(audits).toMatchObject([{ entityId: targetId, actorUserId: actorId }]);
    });
  },
);
