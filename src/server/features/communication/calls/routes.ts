import { Elysia, t } from 'elysia';
import { answerCommunicationCall } from './answer';
import { startConferenceCall } from './conference';
import { declineCommunicationCall } from './decline';
import type { AuthUser } from '@/server/plugins/auth';
import { authPlugin, requireAuth, requireModuleEnabled } from '@/server/plugins/auth';
import {
  createCommunicationCallLivekitTokenCtrl,
  createCommunicationCallsCtrl,
  joinCommunicationVoiceChannelCtrl,
  listCommunicationCallsCtrl,
  updateCommunicationCallStatusCtrl,
} from './controller';
import {
  CommunicationCallsCreateBodySchema,
  CommunicationCallsIdParamSchema,
  CommunicationCallsListQuerySchema,
  CommunicationCallsUpdateStatusBodySchema,
  CommunicationVoiceJoinParamSchema,
} from './schema';

export const CommunicationCallsRoutes = new Elysia({ name: 'calls' })
  .use(authPlugin)
  .get(
    '/',
    async ({ query, user }) =>
      listCommunicationCallsCtrl({
        companyId: (user as AuthUser | null)?.companyId ?? '',
        userId: (user as AuthUser | null)?.sub ?? '',
        threadId: query.threadId ?? undefined,
        channelId: query.channelId ?? undefined,
        status: query.status ?? undefined,
      }),
    {
      query: CommunicationCallsListQuerySchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_calls_livekit')],
    },
  )
  .post(
    '/',
    async ({ body, user }) =>
      createCommunicationCallsCtrl({
        companyId: (user as AuthUser | null)?.companyId ?? '',
        userId: (user as AuthUser | null)?.sub ?? '',
        threadId: body.threadId ?? null,
        channelId: body.channelId ?? null,
        callType: body.callType ?? 'audio',
        livekitRoomName: body.livekitRoomName ?? null,
      }),
    {
      body: CommunicationCallsCreateBodySchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_calls_livekit')],
    },
  )
  .post(
    '/conference',
    ({ body, user }) => {
      const auth = user as AuthUser | null;
      return startConferenceCall({
        companyId: auth?.companyId ?? '',
        userId: auth?.sub ?? '',
        actorScope: {
          branchId: auth?.branchId,
          locationId: auth?.locationId,
          branchType: auth?.branchType,
        },
        userIds: body.userIds,
        callType: body.callType ?? 'audio',
      });
    },
    {
      body: t.Object({
        userIds: t.Array(t.String({ minLength: 1 }), { minItems: 1, maxItems: 12 }),
        callType: t.Optional(t.Union([t.Literal('audio'), t.Literal('video')])),
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('communication_internal'),
        requireModuleEnabled('communication_calls_livekit'),
      ],
    },
  )
  .post(
    '/voice/:channelId/join',
    async ({ params, user, request }) =>
      joinCommunicationVoiceChannelCtrl({
        companyId: (user as AuthUser | null)?.companyId ?? '',
        userId: (user as AuthUser | null)?.sub ?? '',
        channelId: params.channelId,
        requestOrigin: request.headers.get('origin') ?? new URL(request.url).origin,
      }),
    {
      params: CommunicationVoiceJoinParamSchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_calls_livekit')],
    },
  )
  .post(
    '/:id/answer',
    ({ params, user, body }) =>
      answerCommunicationCall({
        companyId: (user as AuthUser | null)?.companyId ?? '',
        userId: (user as AuthUser | null)?.sub ?? '',
        id: params.id,
        key: body.key,
      }),
    {
      params: CommunicationCallsIdParamSchema,
      body: t.Object({ key: t.String({ format: 'uuid' }) }),
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_calls_livekit')],
    },
  )
  .post(
    '/:id/decline',
    ({ params, user }) =>
      declineCommunicationCall({
        companyId: (user as AuthUser | null)?.companyId ?? '',
        userId: (user as AuthUser | null)?.sub ?? '',
        id: params.id,
      }),
    {
      params: CommunicationCallsIdParamSchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_calls_livekit')],
    },
  )
  .post(
    '/:id/livekit-token',
    async ({ params, user, request }) =>
      createCommunicationCallLivekitTokenCtrl({
        companyId: (user as AuthUser | null)?.companyId ?? '',
        userId: (user as AuthUser | null)?.sub ?? '',
        id: params.id,
        requestOrigin: request.headers.get('origin') ?? new URL(request.url).origin,
        answerKey: request.headers.get('x-communication-answer') ?? undefined,
      }),
    {
      params: CommunicationCallsIdParamSchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_calls_livekit')],
    },
  )
  .patch(
    '/:id/status',
    async ({ params, body, user }) =>
      updateCommunicationCallStatusCtrl({
        companyId: (user as AuthUser | null)?.companyId ?? '',
        userId: (user as AuthUser | null)?.sub ?? '',
        id: params.id,
        status: body.status,
      }),
    {
      params: CommunicationCallsIdParamSchema,
      body: CommunicationCallsUpdateStatusBodySchema,
      beforeHandle: [requireAuth(), requireModuleEnabled('communication_calls_livekit')],
    },
  );
