import { t } from 'elysia';

export const CommunicationMessagesIdParamSchema = t.Object({
  id: t.String({ minLength: 1 }),
});

export const CommunicationMessagesListQuerySchema = t.Object({
  threadId: t.String({ minLength: 1 }),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 200 })),
  includeDeleted: t.Optional(t.Union([t.Literal('true'), t.Literal('false')])),
});

export const CommunicationMessagesFlaggedQuerySchema = t.Object({
  threadId: t.String({ minLength: 1 }),
  flag: t.Union([t.Literal('pinnedByUserIds'), t.Literal('starredByUserIds')]),
});

export const CommunicationMessagesReadStateQuerySchema = t.Object({
  threadId: t.String({ minLength: 1 }),
});

export const CommunicationMessagesForwardBodySchema = t.Object({
  threadIds: t.Array(t.String({ minLength: 1 }), { minItems: 1, maxItems: 10 }),
});

export const CommunicationMessagesUnreadCountsQuerySchema = t.Object({});

export const CommunicationMeetingsListQuerySchema = t.Object({
  threadId: t.Optional(t.String({ minLength: 1 })),
  from: t.Optional(t.String({ format: 'date-time' })),
  to: t.Optional(t.String({ format: 'date-time' })),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 500 })),
});

export const CommunicationMessagesCreateBodySchema = t.Object({
  clientMessageId: t.Optional(t.String({ pattern: '^[a-z][a-z0-9]{23}$' })),
  threadId: t.String({ minLength: 1 }),
  body: t.Optional(t.Union([t.String({ minLength: 1 }), t.Null()])),
  messageType: t.Optional(t.String({ minLength: 1 })),
  metadataJson: t.Optional(t.Any()),
  replyToMessageId: t.Optional(t.Union([t.String({ minLength: 1 }), t.Null()])),
});

export const CommunicationMessagesMarkThreadReadBodySchema = t.Object({
  threadId: t.String({ minLength: 1 }),
});

export const CommunicationMessagesUpdateBodySchema = t.Object({
  body: t.Optional(t.Union([t.String({ minLength: 1 }), t.Null()])),
  metadataJson: t.Optional(t.Any()),
});

export const CommunicationMessagesToggleFlagBodySchema = t.Object({
  flag: t.Union([t.Literal('pinnedByUserIds'), t.Literal('starredByUserIds')]),
  enabled: t.Boolean(),
});

export const CommunicationMessagesToggleReactionBodySchema = t.Object({
  emoji: t.String({ minLength: 1, maxLength: 16 }),
  enabled: t.Optional(t.Boolean()),
});
