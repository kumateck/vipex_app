import { Elysia, t } from 'elysia';
import { DeliveryMode, ParcelStatus } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { authPlugin, requireAuth, requirePermissions, type AuthUser } from '@/server/plugins/auth';
import { UUID } from '@/server/schemas/common';
import { Conflict, NotFound } from '@/server/utils/http-error';
import { getRiderReceiverOtpSession } from '../parcel-receiver-otp/rider-session';
import { requestReceiverOtpSvc, verifyReceiverOtpSvc } from '../parcel-receiver-otp/service';
import { getParcelSvc } from '../shipments/parcels.service';
import { getDeliveryByParcelRepo } from './repository';
import { hasPendingDeliveryChangeRequestRepo } from './delivery-change-request.repository';

const targetReceiver = t.Union([t.Literal('main'), t.Literal('second')]);
const guard = [requireAuth(), requirePermissions(PermissionKeys.CanCompleteDoorstepDelivery)];

async function riderOtpScope(parcelId: string, user: AuthUser) {
  const [parcel, delivery] = await Promise.all([
    getParcelSvc(parcelId),
    getDeliveryByParcelRepo(parcelId),
  ]);
  if (
    parcel.companyId !== user.companyId ||
    parcel.isDeleted ||
    delivery?.riderUserId !== user.sub ||
    delivery.mode !== DeliveryMode.DOORSTEP
  )
    throw NotFound('Assigned delivery not found');
  if (
    parcel.status !== ParcelStatus.DISPATCHED ||
    (await hasPendingDeliveryChangeRequestRepo(delivery.id))
  )
    throw Conflict('Delivery must be dispatched with no pending address or fee change');
  return {
    parcelId,
    companyId: parcel.companyId,
    branchId: parcel.destinationId,
    deliveryRiderId: user.sub,
  };
}

export const riderOtpRoutes = new Elysia({ name: 'rider-delivery-otp' })
  .use(authPlugin)
  .get(
    '/dd/:parcelId/otp/session',
    async ({ params, query, user, set }) => {
      set.headers['cache-control'] = 'no-store';
      return getRiderReceiverOtpSession({
        ...(await riderOtpScope(params.parcelId, user as AuthUser)),
        targetReceiver: query.targetReceiver,
      });
    },
    {
      params: t.Object({ parcelId: UUID }),
      query: t.Object({ targetReceiver }),
      beforeHandle: guard,
    },
  )
  .post(
    '/dd/:parcelId/otp/request',
    async ({ params, body, user }) =>
      requestReceiverOtpSvc({
        ...(await riderOtpScope(params.parcelId, user as AuthUser)),
        requestedBy: user!.sub,
        targetReceiver: body.targetReceiver,
      }),
    {
      params: t.Object({ parcelId: UUID }),
      body: t.Object({ targetReceiver }),
      beforeHandle: guard,
    },
  )
  .post(
    '/dd/:parcelId/otp/verify',
    async ({ params, body, user }) =>
      verifyReceiverOtpSvc({
        ...(await riderOtpScope(params.parcelId, user as AuthUser)),
        targetReceiver: body.targetReceiver,
        otp: body.otp,
      }),
    {
      params: t.Object({ parcelId: UUID }),
      body: t.Object({ targetReceiver, otp: t.String({ pattern: '^\\d{6}$' }) }),
      beforeHandle: guard,
    },
  );
