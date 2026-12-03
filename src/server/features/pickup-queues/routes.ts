import { Elysia, t } from 'elysia';
import {
  authPlugin,
  type AuthUser,
  requireAnyPermissions,
  requireAuth,
  requirePermissions,
} from '@/server/plugins/auth';
import { listPickupQueueLocations } from './service';
import { Forbidden } from '@/server/utils/http-error';
import { setPickupQueueHold } from './hold';
import { UUID } from '@/server/schemas/common';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  createPickupQueueCtrl,
  getPickupQueueByParcelCtrl,
  listActivePickupQueueCardsForBranchCtrl,
  listActivePickupQueuesForBranchCtrl,
} from './controller';

const queueBoardGrants = [
  PermissionKeys.CanReadSenderPickupQueue,
  PermissionKeys.CanReadReceiverPickupQueue,
] as const;

function authorizeQueueBoard(user: AuthUser, branchId: string, bucket?: 'SP' | 'TP') {
  if (user.permissions?.includes(PermissionKeys.CanReadParcels)) return;
  const grant =
    bucket === 'SP' ? queueBoardGrants[0] : bucket === 'TP' ? queueBoardGrants[1] : null;
  if (user.branchId !== branchId || !grant || !user.permissions?.includes(grant)) throw Forbidden();
}

export const pickupQueuesRoutes = new Elysia({ name: 'pickup-queues' })
  .use(authPlugin)
  .get(
    '/branch/:branchId/active',
    async ({ params, user }) =>
      listActivePickupQueuesForBranchCtrl(params.branchId, user?.companyId ?? null),
    {
      params: t.Object({ branchId: UUID }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadParcels)],
      detail: { tags: ['Pickup Queues'], summary: 'List active pickup queues for a branch' },
    },
  )
  .get(
    '/branch/:branchId/cards',
    ({ params, query, user }) => {
      authorizeQueueBoard(user!, params.branchId, query.paymentBucket);
      return listActivePickupQueueCardsForBranchCtrl({
        branchId: params.branchId,
        companyId: user?.companyId ?? null,
        paymentBucket: query.paymentBucket,
        locationId: query.locationId,
        todayOnly: query.todayOnly,
      });
    },
    {
      params: t.Object({ branchId: UUID }),
      query: t.Object({
        paymentBucket: t.Optional(t.Union([t.Literal('SP'), t.Literal('TP')])),
        locationId: t.Optional(UUID),
        todayOnly: t.Optional(t.Boolean()),
      }),
      beforeHandle: [
        requireAuth(),
        requireAnyPermissions(PermissionKeys.CanReadParcels, ...queueBoardGrants),
      ],
      detail: {
        tags: ['Pickup Queues'],
        summary: 'List active pickup queue cards for a branch or location',
      },
    },
  )
  .get(
    '/branch/:branchId/locations',
    ({ params, user }) => {
      if (
        user?.branchId !== params.branchId &&
        !user?.permissions?.includes(PermissionKeys.CanReadParcels)
      )
        throw Forbidden();
      return listPickupQueueLocations(params.branchId, user?.companyId ?? null);
    },
    {
      params: t.Object({ branchId: UUID }),
      beforeHandle: [
        requireAuth(),
        requireAnyPermissions(
          PermissionKeys.CanReadParcels,
          PermissionKeys.CanCreatePickupQueue,
          ...queueBoardGrants,
        ),
      ],
    },
  )
  .get(
    '/parcel/:parcelId',
    async ({ params, user }) =>
      getPickupQueueByParcelCtrl(params.parcelId, user?.companyId ?? null),
    {
      params: t.Object({ parcelId: UUID }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadParcels)],
      detail: { tags: ['Pickup Queues'], summary: 'Get pickup queue by parcel' },
    },
  )
  .patch(
    '/:id/hold',
    ({ params, body, user }) =>
      setPickupQueueHold({
        queueId: params.id,
        companyId: user?.companyId ?? '',
        branchId: user?.branchId ?? '',
        actorId: user!.sub,
        comment: body.comment,
      }),
    {
      params: t.Object({ id: UUID }),
      body: t.Object({ comment: t.Union([t.String({ minLength: 1, maxLength: 500 }), t.Null()]) }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCreatePickupQueue)],
      detail: { tags: ['Pickup Queues'], summary: 'Place a queue ticket on hold or resume it' },
    },
  )
  .post(
    '/',
    async ({ body, user }) => {
      const authUser = user as AuthUser;
      return createPickupQueueCtrl({
        ...(body as {
          parcelId: string;
          pickerStaffId?: string | null;
          idCardTypeId?: string | null;
          idCardNumber?: string | null;
          sendSms?: boolean;
        }),
        queuedBy: authUser.sub,
        scope: { companyId: authUser.companyId ?? null, branchId: authUser.branchId ?? null },
      });
    },
    {
      body: t.Object({
        parcelId: UUID,
        pickerStaffId: t.Optional(t.Union([UUID, t.Null()])),
        idCardTypeId: t.Optional(t.Union([UUID, t.Null()])),
        idCardNumber: t.Optional(t.Union([t.String({ maxLength: 255 }), t.Null()])),
        sendSms: t.Optional(t.Boolean()),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCreatePickupQueue)],
      detail: { tags: ['Pickup Queues'], summary: 'Create pickup queue ticket for a parcel' },
    },
  );
