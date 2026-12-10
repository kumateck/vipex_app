import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { createId } from '@paralleldrive/cuid2';
import { companies, users } from './core';
import { commCallSessions } from './communication';

// Meeting links: a LiveKit room with an invite list and a lobby.
export const commMeetings = pgTable(
  'comm_meetings',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    companyId: varchar('company_id', { length: 25 })
      .notNull()
      .references(() => companies.id),
    hostUserId: varchar('host_user_id', { length: 25 })
      .notNull()
      .references(() => users.id),
    title: varchar('title', { length: 160 }).notNull(),
    description: text('description'),
    callType: varchar('call_type', { length: 10 }).notNull().default('video'),
    status: varchar('status', { length: 20 }).notNull().default('scheduled'),
    startsAt: timestamp('starts_at', { withTimezone: false }),
    durationMinutes: integer('duration_minutes').notNull().default(60),
    joinCode: varchar('join_code', { length: 32 }).notNull(),
    allowGuests: boolean('allow_guests').notNull().default(true),
    /** Set when the meeting is the guest link of a group call; it shares that call's room. */
    callId: varchar('call_id', { length: 25 }).references(() => commCallSessions.id),
    /** none | daily | weekdays | weekly | monthly. */
    recurrence: varchar('recurrence', { length: 16 }).notNull().default('none'),
    recurrenceUntil: timestamp('recurrence_until', { withTimezone: false }),
    startedAt: timestamp('started_at', { withTimezone: false }),
    endedAt: timestamp('ended_at', { withTimezone: false }),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (t) => ({
    uqJoinCode: uniqueIndex('comm_meetings_join_code_uq').on(t.joinCode),
    byCompanyStartsAt: index('comm_meetings_company_starts_idx').on(t.companyId, t.startsAt),
    uqCall: uniqueIndex('comm_meetings_call_uq')
      .on(t.callId)
      .where(sql`${t.callId} is not null`),
  }),
);

export const commMeetingInvitees = pgTable(
  'comm_meeting_invitees',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    meetingId: varchar('meeting_id', { length: 25 })
      .notNull()
      .references(() => commMeetings.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 25 }).references(() => users.id),
    guestName: varchar('guest_name', { length: 120 }),
    guestEmail: varchar('guest_email', { length: 255 }),
    inviteToken: varchar('invite_token', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (t) => ({
    uqMeetingUser: uniqueIndex('comm_meeting_invitees_meeting_user_uq').on(t.meetingId, t.userId),
    uqInviteToken: uniqueIndex('comm_meeting_invitees_token_uq').on(t.inviteToken),
    byUser: index('comm_meeting_invitees_user_idx').on(t.userId),
  }),
);

export const commMeetingLobbyRequests = pgTable(
  'comm_meeting_lobby_requests',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    meetingId: varchar('meeting_id', { length: 25 })
      .notNull()
      .references(() => commMeetings.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 25 }).references(() => users.id),
    displayName: varchar('display_name', { length: 120 }).notNull(),
    requestKey: varchar('request_key', { length: 64 }).notNull(),
    status: varchar('status', { length: 20 }).notNull().default('waiting'),
    decidedByUserId: varchar('decided_by_user_id', { length: 25 }).references(() => users.id),
    decidedAt: timestamp('decided_at', { withTimezone: false }),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (t) => ({
    uqRequestKey: uniqueIndex('comm_meeting_lobby_requests_key_uq').on(t.requestKey),
    byMeetingStatus: index('comm_meeting_lobby_requests_meeting_status_idx').on(
      t.meetingId,
      t.status,
    ),
  }),
);
