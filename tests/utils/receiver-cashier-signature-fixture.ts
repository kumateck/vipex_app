import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  branches,
  cashierSessions,
  parcels,
  payments,
  receivingOffices,
  rolePermissions,
} from '@/db/schemas';
import { PaymentMethod } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { createShelfPickupFixture } from './shelf-pickup-fixture';

export async function createReceiverCashierSignatureFixture() {
  const fixture = await createShelfPickupFixture();
  await db.insert(rolePermissions).values({
    roleId: fixture.roleId,
    companyId: fixture.companyId,
    permission: PermissionKeys.CanCreateReceiverPayments,
  });
  await db
    .update(branches)
    .set({
      requireReceiverOtp: false,
      usePickupQueue: true,
      requireReceiverCashierSignature: true,
    })
    .where(eq(branches.id, fixture.branchId));
  await db.insert(cashierSessions).values({
    cashierId: fixture.actor,
    branchId: fixture.branchId,
    scheduledStartTime: new Date(),
    scheduledEndTime: new Date(Date.now() + 86_400_000),
    status: 'ACTIVE',
  });

  async function cleanup() {
    await db.delete(payments).where(eq(payments.companyId, fixture.companyId));
    await db.delete(cashierSessions).where(eq(cashierSessions.cashierId, fixture.actor));
    await db
      .update(parcels)
      .set({ receivingOfficeId: null })
      .where(eq(parcels.companyId, fixture.companyId));
    await db.delete(receivingOffices).where(eq(receivingOffices.locationId, fixture.locationId));
    await fixture.cleanup();
  }

  async function setup() {
    const parcel = await fixture.parcel();
    await db.update(parcels).set({ receivedAt: new Date() }).where(eq(parcels.id, parcel.id));
    const ticket = await fixture.ticket(parcel.id);
    const scope = { companyId: fixture.companyId, branchId: fixture.branchId };
    const payment = {
      ...scope,
      parcelId: parcel.id,
      cashierUserId: fixture.actor,
      amountCedis: 10,
      method: PaymentMethod.CASH,
      confirmedBy: fixture.oldPicker,
      handoverTarget: 'main' as const,
      expectedReceiverId: parcel.receiverId,
      requestSignature: true,
    };
    return { parcel, ticket, scope, payment };
  }
  return { ...fixture, cleanup, setup };
}
