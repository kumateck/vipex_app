import { Elysia, t } from 'elysia';
import { PermissionKeys } from '@/shared/permissions/constants';
import { MAX_HANDOVER_SIGNATURE_LENGTH } from '@/shared/shipments/handover-signature';
import { MAX_RETURN_CHARGE_PSW, type SenderReturnView } from '@/shared/shipments/sender-return';
import {
  authPlugin,
  requireAnyPermissions,
  requireAuth,
  type AuthUser,
} from '@/server/plugins/auth';
import { Forbidden } from '@/server/utils/http-error';
import { UUID } from '@/server/schemas/common';
import { getSenderReturnReceipt } from './receipt';
import { listSenderReturns } from './repository';
import { deliverReturnToSender, receiveSenderReturn } from './service';

const readPermissions = {
  incoming: [PermissionKeys.CanReadParcelReceivingModule, PermissionKeys.CanReadParcels],
  received: [PermissionKeys.CanReadParcelReceivingModule, PermissionKeys.CanReadParcels],
  history: [PermissionKeys.CanReadParcelReceivingModule, PermissionKeys.CanReadParcels],
  pickup: [PermissionKeys.CanCompleteOfficePickup],
  'cashier-history': [PermissionKeys.CanCreateReceiverPayments],
  cashier: [PermissionKeys.CanCreateReceiverPayments],
} as const;

function scope(user: AuthUser, view: SenderReturnView) {
  if (
    !user.companyId ||
    !user.branchId ||
    !readPermissions[view].every((key) => user.permissions?.includes(key))
  ) {
    throw Forbidden('You do not have access to this return workflow');
  }
  return { companyId: user.companyId, branchId: user.branchId, actorId: user.sub };
}

export const senderReturnRoutes = new Elysia({ name: 'parcel-sender-returns' })
  .use(authPlugin)
  .get(
    '/sender-returns',
    ({ query, user }) =>
      listSenderReturns({
        ...scope(user!, query.view),
        ...query,
        page: query.page ?? 1,
      }),
    {
      query: t.Object({
        view: t.Union([
          t.Literal('incoming'),
          t.Literal('received'),
          t.Literal('pickup'),
          t.Literal('cashier'),
          t.Literal('cashier-history'),
          t.Literal('history'),
        ]),
        page: t.Optional(t.Numeric({ minimum: 1, maximum: 100_000, multipleOf: 1 })),
        search: t.Optional(t.String({ maxLength: 255 })),
      }),
      beforeHandle: [requireAuth()],
    },
  )
  .get(
    '/:id/sender-return-receipt',
    ({ params, user }) => getSenderReturnReceipt(scope(user!, 'cashier'), params.id),
    { params: t.Object({ id: UUID }), beforeHandle: [requireAuth()] },
  )
  .post(
    '/:id/receive-at-source',
    ({ params, body, user }) => {
      const returnScope = scope(user!, 'incoming');
      if (
        body.additionalReturnChargePsw &&
        !user!.permissions?.includes(PermissionKeys.CanUpdateParcels)
      ) {
        throw Forbidden('Updating parcels is required to add a return charge');
      }
      return receiveSenderReturn(
        returnScope,
        params.id,
        body.returnTag,
        body.additionalReturnChargePsw,
      );
    },
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        returnTag: t.String({ minLength: 4, maxLength: 64 }),
        additionalReturnChargePsw: t.Optional(
          t.Integer({ minimum: 0, maximum: MAX_RETURN_CHARGE_PSW }),
        ),
      }),
      beforeHandle: [
        requireAuth(),
        requireAnyPermissions(
          PermissionKeys.CanReadParcelIncoming,
          PermissionKeys.CanReadParcelScan,
        ),
      ],
    },
  )
  .post(
    '/:id/deliver-to-sender',
    ({ params, body, user }) =>
      deliverReturnToSender(scope(user!, body.view), {
        ...body,
        parcelId: params.id,
      }),
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        senderId: UUID,
        signatureImage: t.String({ minLength: 1, maxLength: MAX_HANDOVER_SIGNATURE_LENGTH }),
        senderIdentityVerified: t.Literal(true),
        view: t.Union([t.Literal('pickup'), t.Literal('cashier')]),
        principalPsw: t.Integer({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER }),
        returnFeePsw: t.Integer({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER }),
      }),
      beforeHandle: [requireAuth()],
    },
  );
