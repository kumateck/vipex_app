import { Elysia, t } from 'elysia';
import { authPlugin, type AuthUser, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { setPickupQueueHold } from './hold';
import { UUID } from '@/server/schemas/common';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  createPickupQueueCtrl,
  getPickupQueueByParcelCtrl,
  listActivePickupQueueCardsForBranchCtrl,
  listActivePickupQueuesForBranchCtrl,
} from './controller';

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
    async ({ params, query, user }) =>
      listActivePickupQueueCardsForBranchCtrl({
        branchId: params.branchId,
        companyId: user?.companyId ?? null,
        paymentBucket: (query.paymentBucket as 'SP' | 'TP' | undefined) ?? null,
        todayOnly: query.todayOnly,
      }),
    {
      params: t.Object({ branchId: UUID }),
      query: t.Object({
        paymentBucket: t.Optional(t.Union([t.Literal('SP'), t.Literal('TP')])),
        todayOnly: t.Optional(t.Boolean()),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadParcels)],
      detail: { tags: ['Pickup Queues'], summary: 'List active pickup queue cards for a branch' },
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
