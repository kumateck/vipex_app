import { randomUUID } from 'node:crypto';
import { db } from '@/db/config';
import {
  bookingReferencesEnabled,
  fingerprintBookingRequest,
  readBookingRequest,
} from '../booking-references';
import { listReceivingStaffOptions } from './charge-exemption';
import { Elysia, t } from 'elysia';
import { HttpStatus } from '../../utils/http-status';
import { UUID } from '../../schemas/common';
import { createBookingWithParcelsCtrl } from './booking-with-parcels.controller';
import { deferBookingToSenderCashier } from './booking-with-parcels.service';
import {
  authPlugin,
  type AuthUser,
  requireAnyPermissions,
  requireAuth,
  requirePermissions,
} from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import { Forbidden } from '@/server/utils/http-error';
import { BranchType, PaymentResponsibility, UserType } from '@/db/schemas/enums';
import { resolveToBePaidCompletionSessionSvc } from '../cashiers/delegates.service';
import { BadRequest } from '@/server/utils/http-error';
import { assertToBePaidCompletion } from './to-be-paid-completion';
import { listParcelChargeAgentOptionsSvc } from './parcel-charge-agents.service';

export const bookingWithParcelsRoutes = new Elysia({ name: 'booking-create-with-parcels' })
  .use(authPlugin)
  .get('/charge-agent-options', ({ user }) => listParcelChargeAgentOptionsSvc(user!), {
    beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCreateBookingWithParcels)],
    detail: { tags: ['Shipments'], summary: 'List active charge agents at my branch' },
  })
  .get(
    '/receiving-staff-options',
    ({ query, user }) => listReceivingStaffOptions(user!.companyId ?? '', query.destinationId),
    {
      query: t.Object({ destinationId: UUID }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCreateBookingWithParcels)],
      detail: {
        tags: ['Shipments'],
        summary: 'List active receiving staff at a destination branch',
      },
    },
  )
  .post('/request-id', () => ({ requestId: randomUUID() }), {
    beforeHandle: [
      requireAuth(),
      requireAnyPermissions(
        PermissionKeys.CanCreateBookingWithParcels,
        PermissionKeys.CanCreateParcels,
      ),
    ],
  })
  .post(
    '/create-with-parcels',
    async ({ body, set, user }) => {
      const authUser = user as AuthUser;
      if (authUser.branchType === BranchType.HEADOFFICE) {
        throw Forbidden('Head office users cannot create parcel bookings');
      }
      const payload = body as {
        senderId: string;
        requestId?: string;
        nonIndividualSender?: boolean;
        status: number;
        cashierSessionId?: string | null;
        bookingCode?: string | null;
        deferSenderCashierCompletion?: boolean;
        completeToBePaid?: boolean;
        parcels: Array<{
          destinationId: string;
          pickupLocationId?: string | null;
          receiverId: string;
          status: number;
          parcelDetails: string;
          parcelContent: string;
          parcelValueCedis?: number | string | null;
          chargeCedis?: number | string | null;
          plannedToBePaidCedis?: number | string | null;
          method: number;
          trackingCode?: string | null;
          senderPaymentCedis?: number | string | null;
          senderPaymentMethod?: number;
          paymentResponsibility?: number;
          callSender?: boolean;
          homeDeliveryRequested?: boolean;
          chargeAgentUserId?: string | null;
          relatedStaffId?: string | null;
        }>;
      };
      const { requestId, ...bookingDetails } = payload;
      const request =
        requestId && authUser.companyId
          ? {
              companyId: authUser.companyId,
              actorId: authUser.sub,
              requestId,
              fingerprint: fingerprintBookingRequest({
                branchId: authUser.branchId,
                locationId: authUser.locationId ?? null,
                bookingDetails,
              }),
            }
          : undefined;
      if (request) {
        const replay = await readBookingRequest(request);
        if (replay) {
          set.status = HttpStatus.CREATED;
          return replay;
        }
      } else if (await bookingReferencesEnabled(db)) {
        throw BadRequest('A booking request ID is required. Update the app and try again.');
      }
      if (payload.completeToBePaid && payload.deferSenderCashierCompletion) {
        throw BadRequest('Choose either deferred or immediate to-be-paid completion');
      }
      if (payload.completeToBePaid) assertToBePaidCompletion(payload.parcels);
      const completion = payload.completeToBePaid
        ? await resolveToBePaidCompletionSessionSvc({
            userId: authUser.sub,
            companyId: authUser.companyId ?? '',
            branchId: authUser.branchId ?? '',
          })
        : null;
      const createBody = {
        senderId: payload.senderId,
        nonIndividualSender: payload.nonIndividualSender,
        companyId: authUser.companyId ?? '',
        sourceId: authUser.branchId ?? '',
        sourceLocationId: authUser.locationId ?? null,
        status: payload.status,
        createdBy: authUser.sub,
        cashierSessionId: completion?.sessionId ?? payload.cashierSessionId ?? null,
        bookingCode: payload.bookingCode ?? null,
        request,
        requestRequiredForNewReferences: true,
        requireActiveCashierSession:
          !!completion || authUser.userType === UserType.CASHIER || authUser.cashierType != null,
        parcels: payload.parcels.map((parcel) => ({
          ...parcel,
          cashierUserId: completion?.cashierId ?? authUser.sub,
          branchId: authUser.branchId ?? '',
        })),
      };
      const res = await createBookingWithParcelsCtrl(
        payload.deferSenderCashierCompletion ? deferBookingToSenderCashier(createBody) : createBody,
      );
      set.status = HttpStatus.CREATED;
      return res;
    },
    {
      body: t.Object({
        senderId: UUID,
        requestId: t.Optional(
          t.String({ minLength: 16, maxLength: 64, pattern: '^[A-Za-z0-9_-]+$' }),
        ),
        nonIndividualSender: t.Optional(t.Boolean()),
        status: t.Number(),
        deferSenderCashierCompletion: t.Optional(t.Boolean()),
        completeToBePaid: t.Optional(t.Boolean()),
        cashierSessionId: t.Optional(UUID),
        bookingCode: t.Optional(t.String()),
        parcels: t.Array(
          t.Object({
            destinationId: UUID,
            pickupLocationId: t.Optional(t.Union([UUID, t.Null()])),
            receiverId: UUID,
            status: t.Number(),
            parcelDetails: t.String({ minLength: 1, maxLength: 255 }),
            parcelContent: t.String({ minLength: 1, maxLength: 255 }),
            parcelValueCedis: t.Optional(t.Union([t.Number(), t.String(), t.Null()])),
            chargeCedis: t.Optional(t.Union([t.Number(), t.String(), t.Null()])),
            plannedToBePaidCedis: t.Optional(t.Union([t.Number(), t.String(), t.Null()])),
            method: t.Number(), // PaymentMethod enum value
            trackingCode: t.Optional(t.Union([t.String(), t.Null()])),
            senderPaymentCedis: t.Optional(t.Union([t.Number(), t.String(), t.Null()])),
            senderPaymentMethod: t.Optional(t.Number()),
            paymentResponsibility: t.Optional(
              t.Union([
                t.Literal(PaymentResponsibility.SENDER),
                t.Literal(PaymentResponsibility.RECIPIENT),
                t.Literal(PaymentResponsibility.SPLIT),
              ]),
            ),
            callSender: t.Optional(t.Boolean()),
            homeDeliveryRequested: t.Optional(t.Boolean()),
            chargeAgentUserId: t.Optional(t.Union([UUID, t.Null()])),
            relatedStaffId: t.Optional(t.Union([UUID, t.Null()])),
          }),
          { minItems: 1 },
        ),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanCreateBookingWithParcels)],
      detail: {
        tags: ['Shipments'],
        summary: 'Create booking with parcels and optional sender payments (atomic)',
        description:
          'Creates a booking, N parcels, and optional sender principal payments per parcel in a single transaction. Money is accepted in cedis.decimals and stored as pesewas.',
      },
    },
  );
