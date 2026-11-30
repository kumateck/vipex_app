import { closeSessionSvc } from '@/server/features/cashiers/service';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createId } from '@paralleldrive/cuid2';
import { eq, inArray } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  cashierSessions,
  customers,
  parcelReceiverOtps,
  parcels,
  payments,
  receiverCashierDelegates,
  rolePermissions,
  users,
} from '@/db/schemas';
import { CashierType, PaymentMethod, UserType } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  assignReceiverDelegation,
  getReceiverDelegationOverview,
  revokeReceiverDelegation,
} from '@/server/features/cashiers/receiver-delegation/service';
import { collectReceiverPaymentAndDeliverSvc } from '@/server/features/payments/service';
import { confirmSignedReceiverHandover } from '@/server/features/payments/services/receiver-handover.service';
import type { AuthUser } from '@/server/plugins/auth';
import { createReceiverHandoverFixture } from '../utils/receiver-handover-fixture';

describe('receiver cashier delegation', () => {
  let fixture: Awaited<ReturnType<typeof createReceiverHandoverFixture>>;
  beforeAll(async () => {
    fixture = await createReceiverHandoverFixture();
    await db
      .update(users)
      .set({ cashierType: CashierType.TOBEPAID, userType: UserType.CASHIER })
      .where(inArray(users.id, [fixture.actor, fixture.oldPicker]));
    await db.insert(rolePermissions).values({
      roleId: fixture.roleId,
      companyId: fixture.companyId,
      permission: PermissionKeys.CanCreateReceiverPayments,
    });
  });
  afterAll(async () => {
    if (!fixture) return;
    const sessions = await db
      .select({ id: cashierSessions.id })
      .from(cashierSessions)
      .where(eq(cashierSessions.cashierId, fixture.actor));
    await db.delete(receiverCashierDelegates).where(
      inArray(
        receiverCashierDelegates.sessionId,
        sessions.map(({ id }) => id),
      ),
    );
    await db.delete(parcelReceiverOtps).where(eq(parcelReceiverOtps.companyId, fixture.companyId));
    await fixture.cleanup();
  });
  const actor = (sub: string) => ({ ...fixture.scope, sub }) as AuthUser;

  test.each(['assist', 'cover'] as const)(
    'prepares as delegate and posts %s sales to the owner session',
    async (mode) => {
      const { id } = await assignReceiverDelegation(actor(fixture.actor), fixture.oldPicker, mode);
      const parcel = await fixture.parcel();
      await db.update(parcels).set({ receivedAt: new Date() }).where(eq(parcels.id, parcel.id));
      const phone = '0245550100';
      await db
        .update(customers)
        .set({ telephone: phone })
        .where(eq(customers.id, parcel.receiverId));
      const token = createId();
      const expiresAt = new Date(Date.now() + 600_000);
      await db.insert(parcelReceiverOtps).values({
        ...fixture.scope,
        parcelId: parcel.id,
        phone,
        targetReceiver: 'main',
        createdBy: fixture.oldPicker,
        otpHash: 'fixture',
        expiresAt,
        verifiedAt: new Date(),
        verificationToken: token,
        verificationTokenExpiresAt: expiresAt,
      });
      const result = await collectReceiverPaymentAndDeliverSvc({
        ...fixture.scope,
        parcelId: parcel.id,
        cashierUserId: fixture.oldPicker,
        receiverDelegationId: id,
        method: PaymentMethod.CASH,
        confirmedBy: fixture.oldPicker,
        expectedReceiverId: parcel.receiverId,
        amountCedis: 10,
        storageAmountCedis: 0,
        requestSignature: true,
        handoverTarget: 'main',
        receiverOtpTarget: 'main',
        receiverOtpVerificationToken: token,
      });
      const pending = {
        ...fixture.scope,
        parcelId: parcel.id,
        handoverId: result.handoverId!,
        actorId: fixture.oldPicker,
      };
      expect(result.awaitingSignature).toBe(true);
      expect(await db.select().from(payments).where(eq(payments.parcelId, parcel.id))).toHaveLength(
        0,
      );
      const overview = await getReceiverDelegationOverview(actor(fixture.actor));
      await expect(
        closeSessionSvc(overview.sessionId!, { endTime: new Date().toISOString() }),
      ).rejects.toThrow('Finish pending delegated');
      await fixture.sign(pending);
      if (mode === 'assist')
        await expect(confirmSignedReceiverHandover(pending)).rejects.toThrow(
          'original receiver cashier',
        );
      await confirmSignedReceiverHandover({
        ...pending,
        actorId: mode === 'assist' ? fixture.actor : fixture.oldPicker,
      });
      expect(
        await db.select().from(payments).where(eq(payments.parcelId, parcel.id)),
      ).toMatchObject([{ cashierUserId: fixture.actor, grossAmountPsw: 1000 }]);
      const report = await getReceiverDelegationOverview(actor(fixture.actor));
      expect(report.work.filter((row) => row.parcelId === parcel.id)).toMatchObject([
        { state: 'confirmed', amountPsw: 1000, sessionId: report.sessionId },
        { state: 'prepared', amountPsw: 1000, sessionId: report.sessionId },
      ]);
      await revokeReceiverDelegation(actor(fixture.actor), id);
    },
  );
});
