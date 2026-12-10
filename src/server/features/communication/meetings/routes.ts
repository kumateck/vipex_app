import { Elysia } from 'elysia';
import type { AuthUser } from '@/server/plugins/auth';
import { authPlugin, requireAuth, requireModuleEnabled } from '@/server/plugins/auth';
import { joinMeetingAsUserSvc } from './join-service';
import { decideLobbySvc, listLobbySvc } from './lobby-service';
import { meetingPublicRoutes } from './public-routes';
import {
  MeetingCodeParamSchema,
  MeetingCreateBodySchema,
  MeetingIdParamSchema,
  MeetingListQuerySchema,
  MeetingLobbyDecisionBodySchema,
  MeetingLobbyParamSchema,
  MeetingUpdateBodySchema,
  MeetingUserJoinBodySchema,
} from './schema';
import {
  closeMeetingSvc,
  createMeetingSvc,
  getMeetingSvc,
  listMeetingsSvc,
  updateMeetingSvc,
} from './service';

const guard = [requireAuth(), requireModuleEnabled('communication_calls_livekit')];
const actor = (user: unknown) => ({
  companyId: (user as AuthUser | null)?.companyId ?? '',
  userId: (user as AuthUser | null)?.sub ?? '',
});
const toDate = (value: string | null | undefined) =>
  value === undefined ? undefined : value === null ? null : new Date(value);

export const CommunicationMeetingsRoutes = new Elysia({ name: 'meetings' })
  .use(meetingPublicRoutes)
  .use(authPlugin)
  .get(
    '/',
    ({ user, query }) => listMeetingsSvc({ ...actor(user), scope: query.scope ?? 'upcoming' }),
    {
      query: MeetingListQuerySchema,
      beforeHandle: guard,
    },
  )
  .post(
    '/',
    ({ user, body }) =>
      createMeetingSvc({
        ...actor(user),
        title: body.title.trim(),
        description: body.description?.trim() || null,
        callType: body.callType ?? 'video',
        startsAt: toDate(body.startsAt) ?? null,
        durationMinutes: body.durationMinutes ?? 60,
        allowGuests: body.allowGuests ?? true,
        recurrence: body.recurrence ?? 'none',
        recurrenceUntil: toDate(body.recurrenceUntil) ?? null,
        inviteeUserIds: body.inviteeUserIds ?? [],
        guests: (body.guests ?? []).map((guest) => ({
          name: guest.name,
          email: guest.email ?? null,
        })),
      }),
    { body: MeetingCreateBodySchema, beforeHandle: guard },
  )
  .post(
    '/join/:code',
    ({ user, params, body, request }) =>
      joinMeetingAsUserSvc({
        userId: actor(user).userId,
        code: params.code,
        askAgain: body.askAgain ?? false,
        requestOrigin: request.headers.get('origin') ?? new URL(request.url).origin,
      }),
    {
      params: MeetingCodeParamSchema,
      body: MeetingUserJoinBodySchema,
      beforeHandle: [requireAuth()],
    },
  )
  .get('/:id', ({ user, params }) => getMeetingSvc({ ...actor(user), id: params.id }), {
    params: MeetingIdParamSchema,
    beforeHandle: guard,
  })
  .patch(
    '/:id',
    ({ user, params, body }) =>
      updateMeetingSvc({
        ...actor(user),
        id: params.id,
        title: body.title?.trim(),
        description: body.description === undefined ? undefined : body.description?.trim() || null,
        startsAt: toDate(body.startsAt),
        durationMinutes: body.durationMinutes,
        allowGuests: body.allowGuests,
        recurrence: body.recurrence,
        recurrenceUntil: toDate(body.recurrenceUntil),
        addUserIds: body.addUserIds,
        addGuests: body.addGuests?.map((guest) => ({
          name: guest.name,
          email: guest.email ?? null,
        })),
        removeInviteeIds: body.removeInviteeIds,
      }),
    { params: MeetingIdParamSchema, body: MeetingUpdateBodySchema, beforeHandle: guard },
  )
  .post(
    '/:id/cancel',
    ({ user, params }) => closeMeetingSvc({ ...actor(user), id: params.id, action: 'cancel' }),
    {
      params: MeetingIdParamSchema,
      beforeHandle: guard,
    },
  )
  .post(
    '/:id/end',
    ({ user, params }) => closeMeetingSvc({ ...actor(user), id: params.id, action: 'end' }),
    {
      params: MeetingIdParamSchema,
      beforeHandle: guard,
    },
  )
  .get('/:id/lobby', ({ user, params }) => listLobbySvc({ ...actor(user), id: params.id }), {
    params: MeetingIdParamSchema,
    beforeHandle: guard,
  })
  .post(
    '/:id/lobby/:requestId',
    ({ user, params, body }) =>
      decideLobbySvc({
        ...actor(user),
        id: params.id,
        requestId: params.requestId,
        decision: body.decision,
      }),
    { params: MeetingLobbyParamSchema, body: MeetingLobbyDecisionBodySchema, beforeHandle: guard },
  );
