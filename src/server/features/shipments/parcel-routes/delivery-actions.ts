import { Elysia, t } from 'elysia';
import { authPlugin, type AuthUser, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import { UUID } from '../../../schemas/common';
import { listParcelsCtrl } from '../parcels.controller';
import { ParcelStatus } from '@/db/schemas/enums';
import { reverseParcelDeliverySvc } from '../parcel-delivery-reversal.service';
import { getReturnStickerSvc } from '../return-sticker.service';
import { returnParcelToSourceSvc } from '../return-to-source.service';
import { emptyParcelList } from './helpers';
import { MAX_HANDOVER_SIGNATURE_LENGTH } from '@/shared/shipments/handover-signature';
import { confirmOfficePickupSvc } from '../parcel-services/confirm-office-pickup';
export const routes = new Elysia({ name: 'parcel-delivery-actions' })
  .use(authPlugin)
  .post(
    '/:id/confirm-office-pickup',
    ({ params, body, user }) => {
      const actor = user as AuthUser;
      return confirmOfficePickupSvc({
        ...body,
        parcelId: params.id,
        companyId: actor.companyId ?? '',
        branchId: actor.branchId ?? '',
        locationId: actor.locationId,
        actorUserId: actor.sub,
      });
    },
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        confirmedBy: UUID,
        handoverTarget: t.Union([t.Literal('main'), t.Literal('second')]),
        signatureImage: t.String({ minLength: 1, maxLength: MAX_HANDOVER_SIGNATURE_LENGTH }),
        expectedMainReceiverId: UUID,
        expectedSecondReceiverId: t.Union([UUID, t.Null()]),
        secondReceiverId: t.Union([UUID, t.Null()]),
        cardId: t.Union([UUID, t.Null()]),
        cardNumber: t.Union([t.String({ maxLength: 255 }), t.Null()]),
        secondCardId: t.Union([UUID, t.Null()]),
        secondCardNumber: t.Union([t.String({ maxLength: 255 }), t.Null()]),
        otpAuthorizationId: t.Optional(UUID),
        receiverOtpVerificationToken: t.Optional(t.String({ minLength: 1 })),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCompleteOfficePickup)],
      detail: {
        tags: ['Shipments'],
        summary: 'Confirm signed office pickup without collecting payment',
      },
    },
  )
  .get(
    '/delivery-reversal-candidates',
    async ({ query, user }) => {
      const authUser = user as AuthUser;
      if (!authUser.companyId || !authUser.branchId) return emptyParcelList(query);
      return listParcelsCtrl({
        page: query.page,
        pageSize: query.pageSize,
        search: query.search,
        filters: {
          companyId: authUser.companyId,
          destinationId: authUser.branchId,
          statuses: [ParcelStatus.DELIVERED_BY_OFFICE, ParcelStatus.DELIVERED_AT_HOME],
        },
      });
    },
    {
      query: t.Object({
        page: t.Optional(t.Number({ minimum: 1 })),
        pageSize: t.Optional(t.Number({ minimum: 1, maximum: 100 })),
        search: t.Optional(t.String()),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReverseParcelDelivery)],
      detail: { tags: ['Shipments'], summary: 'List delivered parcels at the current branch' },
    },
  )
  .post(
    '/:id/reverse-delivery',
    async ({ params, body, user }) => {
      const authUser = user as AuthUser;
      return reverseParcelDeliverySvc({
        parcelId: params.id,
        companyId: authUser.companyId ?? '',
        branchId: authUser.branchId ?? '',
        actorUserId: authUser.sub,
        reason: body.reason,
      });
    },
    {
      params: t.Object({ id: UUID }),
      body: t.Object({ reason: t.String({ minLength: 5, maxLength: 500 }) }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReverseParcelDelivery)],
      detail: { tags: ['Shipments'], summary: 'Reverse a parcel delivery confirmation' },
    },
  )
  .get(
    '/:id/return-sticker',
    ({ params, user }) => getReturnStickerSvc(params.id, user as AuthUser),
    {
      params: t.Object({ id: UUID }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanReadParcels)],
      detail: {
        tags: ['Shipments'],
        summary: 'Get the return sticker for a parcel at either branch',
      },
    },
  )
  .post(
    '/:id/return-to-source',
    async ({ params, body, user }) => {
      const authUser = user as AuthUser;
      return returnParcelToSourceSvc({
        parcelId: params.id,
        companyId: authUser.companyId ?? '',
        branchId: authUser.branchId ?? '',
        actorUserId: authUser.sub,
        reason: body.reason,
        returnChargeCedis: body.returnChargeCedis,
      });
    },
    {
      params: t.Object({ id: UUID }),
      body: t.Object({
        reason: t.String({ minLength: 5, maxLength: 500 }),
        returnChargeCedis: t.Optional(
          t.Union([t.String({ maxLength: 15 }), t.Number({ minimum: 0 })]),
        ),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanUpdateParcels)],
      detail: { tags: ['Shipments'], summary: 'Record return to source branch' },
    },
  );
