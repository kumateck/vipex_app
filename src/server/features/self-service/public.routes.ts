import { Elysia, t } from 'elysia';
import { UUID, Telephone } from '../../schemas/common';
import { SELF_SERVICE_TERMS_VERSION } from '@/shared/self-service/terms';
import { HttpError } from '@/server/utils/http-error';
import {
  getSelfServiceBranchInfoCtrl,
  issueSelfServiceSessionCtrl,
  listSelfServiceDestinationBranchesCtrl,
  listSelfServiceDestinationLocationsCtrl,
  lookupSelfServiceCustomerCtrl,
  submitSelfServiceDraftCtrl,
  submitSelfServiceGroupDraftCtrl,
} from './public.controller';
import {
  SELF_SERVICE_MAX_RECEIVERS,
  SELF_SERVICE_MIN_GROUP_RECEIVERS,
} from '@/shared/self-service/limits';

function clientIp(request: Request): string | null {
  const header = request.headers.get('x-forwarded-for');
  return header?.split(',')[0]?.trim() || null;
}

function sessionToken(request: Request): string {
  return request.headers.get('x-self-service-session')?.trim() ?? '';
}

/** Copies a quota's retry delay to the `Retry-After` header before rethrowing. */
async function withRetryAfter<T>(set: { headers: Record<string, unknown> }, run: () => Promise<T>) {
  try {
    return await run();
  } catch (error) {
    const retryAfter = error instanceof HttpError ? error.details?.retryAfterSeconds : undefined;
    if (typeof retryAfter === 'number') set.headers['retry-after'] = String(retryAfter);
    throw error;
  }
}

const DraftContact = t.Object({
  fullname: t.String({ minLength: 1, maxLength: 255 }),
  phone: Telephone,
  phone2: t.Optional(t.Union([t.String({ maxLength: 30 }), t.Null()])),
  customerId: t.Optional(t.Union([UUID, t.Null()])),
});

// Customers have no staff identity, so these routes use a short-lived,
// branch-bound self-service session instead of staff authentication.
export const selfServicePublicRoutes = new Elysia({ name: 'self-service-public' })
  .post(
    '/sessions',
    async ({ body, request }) =>
      issueSelfServiceSessionCtrl({ branchId: body.branchId, requestIp: clientIp(request) }),
    {
      body: t.Object({ branchId: UUID }),
      detail: { tags: ['Self-Service'], summary: 'Start a temporary self-service session' },
    },
  )
  .get(
    '/branches/:branchId',
    async ({ params, request }) =>
      getSelfServiceBranchInfoCtrl({
        branchId: params.branchId,
        sessionToken: sessionToken(request),
      }),
    {
      params: t.Object({ branchId: UUID }),
      detail: { tags: ['Self-Service'], summary: 'Get branch info for a self-service link' },
    },
  )
  .get(
    '/customers/lookup',
    async ({ query, request }) =>
      lookupSelfServiceCustomerCtrl({
        branchId: query.branchId,
        phone: query.phone,
        sessionToken: sessionToken(request),
        requestIp: clientIp(request),
      }),
    {
      query: t.Object({ branchId: UUID, phone: Telephone }),
      detail: {
        tags: ['Self-Service'],
        summary: 'Look up an existing customer by exact phone match (name only)',
      },
    },
  )
  .get(
    '/destinations/branches',
    async ({ query, request }) =>
      listSelfServiceDestinationBranchesCtrl({
        sourceBranchId: query.sourceBranchId,
        sessionToken: sessionToken(request),
      }),
    {
      query: t.Object({ sourceBranchId: UUID }),
      detail: { tags: ['Self-Service'], summary: 'List valid destination branches' },
    },
  )
  .get(
    '/destinations/locations',
    async ({ query, request }) =>
      listSelfServiceDestinationLocationsCtrl({
        sourceBranchId: query.sourceBranchId,
        destinationBranchId: query.destinationBranchId,
        sessionToken: sessionToken(request),
      }),
    {
      query: t.Object({ sourceBranchId: UUID, destinationBranchId: UUID }),
      detail: { tags: ['Self-Service'], summary: 'List locations for a destination branch' },
    },
  )
  .post(
    '/drafts',
    async ({ body, request, set }) =>
      withRetryAfter(set, () =>
        submitSelfServiceDraftCtrl({
          ...body,
          requestIp: clientIp(request),
          sessionToken: sessionToken(request),
        }),
      ),
    {
      body: t.Object({
        branchId: UUID,
        sender: DraftContact,
        receiver: DraftContact,
        destinationBranchId: UUID,
        destinationLocationId: t.Optional(t.Union([UUID, t.Null()])),
        parcelContent: t.String({ minLength: 1, maxLength: 255 }),
        parcelValueCedis: t.Union([t.Number({ minimum: 0 }), t.String()]),
        // Deprecated: CS is set by staff at completion; accepted only so stale clients still submit.
        callSender: t.Optional(t.Boolean()),
        termsAccepted: t.Literal(true),
        termsVersion: t.Literal(SELF_SERVICE_TERMS_VERSION),
      }),
      detail: { tags: ['Self-Service'], summary: 'Submit a self-service booking draft' },
    },
  )
  .post(
    '/drafts/group',
    async ({ body, request, set }) =>
      withRetryAfter(set, () =>
        submitSelfServiceGroupDraftCtrl({
          ...body,
          requestIp: clientIp(request),
          sessionToken: sessionToken(request),
        }),
      ),
    {
      body: t.Object({
        branchId: UUID,
        sender: DraftContact,
        receivers: t.Array(
          t.Object({
            receiver: DraftContact,
            destinationBranchId: UUID,
            parcelContent: t.String({ minLength: 1, maxLength: 255 }),
            parcelValueCedis: t.Union([t.Number({ minimum: 0 }), t.String()]),
          }),
          { minItems: SELF_SERVICE_MIN_GROUP_RECEIVERS, maxItems: SELF_SERVICE_MAX_RECEIVERS },
        ),
        termsAccepted: t.Literal(true),
        termsVersion: t.Literal(SELF_SERVICE_TERMS_VERSION),
      }),
      detail: {
        tags: ['Self-Service'],
        summary: 'Submit one sender\'s drafts for 2–5 receivers in one transaction',
      },
    },
  );
