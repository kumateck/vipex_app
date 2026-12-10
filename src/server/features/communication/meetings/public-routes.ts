import { Elysia } from 'elysia';
import { getMeetingPublicSummarySvc, joinMeetingAsGuestSvc } from './join-service';
import { meetingPublicRateLimit } from './rate-limit';
import { MeetingCodeParamSchema, MeetingGuestJoinBodySchema } from './schema';

function origin(request: Request) {
  return request.headers.get('origin') ?? new URL(request.url).origin;
}

// Outside guests have no account. The join code finds the meeting; a personal invite
// token or a lobby request key decides whether they may enter.
export const meetingPublicRoutes = new Elysia({ name: 'meetings-public' })
  .get('/public/:code', ({ params }) => getMeetingPublicSummarySvc(params.code), {
    params: MeetingCodeParamSchema,
    beforeHandle: [meetingPublicRateLimit()],
  })
  .post(
    '/public/:code/join',
    ({ params, body, request }) =>
      joinMeetingAsGuestSvc({
        code: params.code,
        name: body.name ?? '',
        inviteToken: body.inviteToken ?? null,
        requestKey: body.requestKey ?? null,
        askAgain: body.askAgain ?? false,
        requestOrigin: origin(request),
      }),
    {
      params: MeetingCodeParamSchema,
      body: MeetingGuestJoinBodySchema,
      beforeHandle: [meetingPublicRateLimit()],
    },
  );
