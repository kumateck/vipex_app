import { t } from 'elysia';

const Guest = t.Object({
  name: t.String({ minLength: 1, maxLength: 120 }),
  email: t.Optional(t.Union([t.String({ format: 'email', maxLength: 255 }), t.Null()])),
});
const UserIds = t.Array(t.String({ minLength: 1, maxLength: 25 }), { maxItems: 100 });
const Duration = t.Integer({ minimum: 5, maximum: 600 });
const StartsAt = t.Union([t.String({ format: 'date-time' }), t.Null()]);
const Recurrence = t.Union([
  t.Literal('none'),
  t.Literal('daily'),
  t.Literal('weekdays'),
  t.Literal('weekly'),
  t.Literal('monthly'),
]);

export const MeetingIdParamSchema = t.Object({ id: t.String({ minLength: 1, maxLength: 25 }) });
export const MeetingLobbyParamSchema = t.Object({
  id: t.String({ minLength: 1, maxLength: 25 }),
  requestId: t.String({ minLength: 1, maxLength: 25 }),
});
export const MeetingCodeParamSchema = t.Object({ code: t.String({ minLength: 1, maxLength: 32 }) });

export const MeetingListQuerySchema = t.Object({
  scope: t.Optional(t.Union([t.Literal('upcoming'), t.Literal('past')])),
});

export const MeetingCreateBodySchema = t.Object({
  title: t.String({ minLength: 1, maxLength: 160 }),
  description: t.Optional(t.Union([t.String({ maxLength: 2000 }), t.Null()])),
  callType: t.Optional(t.Union([t.Literal('audio'), t.Literal('video')])),
  startsAt: t.Optional(StartsAt),
  durationMinutes: t.Optional(Duration),
  allowGuests: t.Optional(t.Boolean()),
  recurrence: t.Optional(Recurrence),
  recurrenceUntil: t.Optional(StartsAt),
  inviteeUserIds: t.Optional(UserIds),
  guests: t.Optional(t.Array(Guest, { maxItems: 100 })),
});

export const MeetingUpdateBodySchema = t.Object({
  title: t.Optional(t.String({ minLength: 1, maxLength: 160 })),
  description: t.Optional(t.Union([t.String({ maxLength: 2000 }), t.Null()])),
  startsAt: t.Optional(StartsAt),
  durationMinutes: t.Optional(Duration),
  allowGuests: t.Optional(t.Boolean()),
  recurrence: t.Optional(Recurrence),
  recurrenceUntil: t.Optional(StartsAt),
  addUserIds: t.Optional(UserIds),
  addGuests: t.Optional(t.Array(Guest, { maxItems: 100 })),
  removeInviteeIds: t.Optional(UserIds),
});

export const MeetingLobbyDecisionBodySchema = t.Object({
  decision: t.Union([t.Literal('admitted'), t.Literal('declined')]),
});

export const MeetingUserJoinBodySchema = t.Object({ askAgain: t.Optional(t.Boolean()) });

export const MeetingGuestJoinBodySchema = t.Object({
  name: t.Optional(t.String({ maxLength: 80 })),
  inviteToken: t.Optional(t.Union([t.String({ maxLength: 64 }), t.Null()])),
  requestKey: t.Optional(t.Union([t.String({ maxLength: 64 }), t.Null()])),
  askAgain: t.Optional(t.Boolean()),
});
