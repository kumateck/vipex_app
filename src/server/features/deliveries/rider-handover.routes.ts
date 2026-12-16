import { Elysia, t } from 'elysia';
import { PermissionKeys } from '@/shared/permissions/constants';
import { UUID } from '@/server/schemas/common';
import { authPlugin, type AuthUser, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { riderOtpRoutes } from './rider-otp.routes';
import { ddReturnToOfficeCtrl, ddRiderGivenCtrl } from './controller';
import { addRiderSecondReceiverSvc } from './add-rider-second-receiver.service';

export const riderHandoverRoutes = new Elysia({ name: 'rider-handover' })
  .use(authPlugin)
  .use(riderOtpRoutes)
  .put(
    '/dd/:parcelId/second-receiver',
    ({ params, body, user }) => {
      const actor = user as AuthUser;
      return addRiderSecondReceiverSvc({
        ...body,
        parcelId: params.parcelId,
        companyId: actor.companyId ?? '',
        riderUserId: actor.sub,
      });
    },
    {
      params: t.Object({ parcelId: UUID }),
      body: t.Object({
        fullname: t.String({ minLength: 1, maxLength: 255 }),
        telephone: t.String({ pattern: '^\\d{10}$' }),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCompleteDoorstepDelivery)],
      detail: { tags: ['Deliveries'], summary: 'Assigned rider adds a missing second receiver' },
    },
  )
  .post(
    '/dd/:parcelId/rider-given',
    async ({ params, body, user }) => {
      const actor = user as AuthUser;
      return ddRiderGivenCtrl({
        parcelId: params.parcelId,
        riderUserId: actor.sub,
        signatureImage: body.signatureImage,
        receiverOtpVerificationToken: body.receiverOtpVerificationToken,
        principalAmountCedis: body.principalAmountCedis,
        deliveryFeeAmountCedis: body.deliveryFeeAmountCedis,
        secondReceiverId: body.secondReceiverId,
        handoverTarget: body.handoverTarget,
        cardId: body.cardId,
        cardNumber: body.cardNumber,
        secondCardId: body.secondCardId,
        secondCardNumber: body.secondCardNumber,
      });
    },
    {
      params: t.Object({ parcelId: UUID }),
      body: t.Object({
        riderUserId: UUID,
        signatureImage: t.String({ minLength: 10 }),
        receiverOtpVerificationToken: t.Optional(
          t.Union([t.String({ minLength: 1, maxLength: 64 }), t.Null()]),
        ),
        principalAmountCedis: t.Optional(t.Union([t.Number(), t.String(), t.Null()])),
        deliveryFeeAmountCedis: t.Optional(t.Union([t.Number(), t.String(), t.Null()])),
        handoverTarget: t.Optional(t.Union([t.Literal('main'), t.Literal('second')])),
        secondReceiverId: t.Optional(t.Union([UUID, t.Null()])),
        cardId: t.Optional(t.Union([UUID, t.Null()])),
        cardNumber: t.Optional(t.Union([t.String(), t.Null()])),
        secondCardId: t.Optional(t.Union([UUID, t.Null()])),
        secondCardNumber: t.Optional(t.Union([t.String(), t.Null()])),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCompleteDoorstepDelivery)],
      detail: { tags: ['Deliveries'], summary: 'Rider confirms signed handover and collection' },
    },
  )
  .post(
    '/dd/:parcelId/returned',
    async ({ params, user }) =>
      ddReturnToOfficeCtrl({ parcelId: params.parcelId, riderUserId: (user as AuthUser).sub }),
    {
      params: t.Object({ parcelId: UUID }),
      body: t.Object({ riderUserId: UUID }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCompleteDoorstepDelivery)],
      detail: { tags: ['Deliveries'], summary: 'Rider returns parcel to office' },
    },
  );
