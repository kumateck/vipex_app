import { describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { customers, parcels, ParcelStatus, rolePermissions } from '@/db/schemas';
import { PermissionKeys } from '@/shared/permissions/constants';
import { returnParcelToSourceSvc } from '@/server/features/shipments/return-to-source.service';
import { senderReturnRoutes } from '@/server/features/shipments/sender-returns/routes';
import { errorHandler } from '@/server/middlewares/error-handler';
import { signAccessToken } from '@/server/utils/jwt';
import { MAX_RETURN_CHARGE_PSW } from '@/shared/shipments/sender-return';
import { useSenderReturnContext } from '../utils/sender-return-test-context';

describe('additional return charge on arrival at source', () => {
  const context = useSenderReturnContext();

  test('requires parcel updates for a positive charge and rejects exempt or oversized charges', async () => {
    const { fixture, destinationId } = context;
    await db.insert(rolePermissions).values(
      [
        PermissionKeys.CanReadParcelReceivingModule,
        PermissionKeys.CanReadParcels,
        PermissionKeys.CanReadParcelIncoming,
      ].map((permission) => ({
        roleId: fixture.roleId,
        companyId: fixture.companyId,
        permission,
      })),
    );
    const app = new Elysia().use(errorHandler).use(senderReturnRoutes);
    const token = await signAccessToken({ sub: fixture.actor });
    const createReturn = async (chargeExempt = false) => {
      const parcel = await fixture.parcel(undefined, {
        status: ParcelStatus.ARRIVED_AT_DESTINATION,
        destinationId,
        ...(chargeExempt ? { chargePsw: 0, plannedToBePaidPsw: 0 } : {}),
      });
      return returnParcelToSourceSvc({
        parcelId: parcel.id,
        companyId: fixture.companyId,
        branchId: destinationId,
        actorUserId: fixture.actor,
        reason: 'Original sender requested the return',
        returnChargeCedis: chargeExempt ? undefined : '0.01',
      });
    };
    const receive = async (returned: Awaited<ReturnType<typeof createReturn>>, charge?: number) =>
      app.handle(
        new Request(`http://localhost/${returned.id}/receive-at-source`, {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          body: JSON.stringify({
            returnTag: returned.returnTag,
            additionalReturnChargePsw: charge,
          }),
        }),
      );

    const unchargedReceipt = await createReturn();
    expect((await receive(unchargedReceipt, 100)).status).toBe(403);
    expect(await (await receive(unchargedReceipt)).json()).toMatchObject({
      alreadyReceived: false,
    });

    await db.insert(rolePermissions).values({
      roleId: fixture.roleId,
      companyId: fixture.companyId,
      permission: PermissionKeys.CanUpdateParcels,
    });
    const chargeableReturn = await createReturn();
    expect((await receive(chargeableReturn, MAX_RETURN_CHARGE_PSW)).status).toBe(400);
    expect(await (await receive(chargeableReturn, 200)).json()).toMatchObject({
      alreadyReceived: false,
    });
    expect(await (await receive(chargeableReturn, 500)).json()).toMatchObject({
      alreadyReceived: true,
    });
    const [saved] = await db
      .select({ returnChargePsw: parcels.returnChargePsw, senderId: parcels.senderId })
      .from(parcels)
      .where(eq(parcels.id, chargeableReturn.id));
    expect(saved?.returnChargePsw).toBe(201);

    await db.update(customers).set({ customerType: 2 }).where(eq(customers.id, saved!.senderId));
    const exemptReturn = await createReturn(true);
    expect((await receive(exemptReturn, 100)).status).toBe(400);
    expect(await (await receive(exemptReturn, 0)).json()).toMatchObject({ alreadyReceived: false });
  });
});
