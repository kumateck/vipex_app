import { index, pgTable, text, timestamp, uniqueIndex, varchar } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies, users } from './core';
import { commMessages, commThreads } from './communication';

/**
 * A chat message a participant reported for review. `messageBody` keeps the text as it was
 * when reported, so moderators can still read it after the message is edited or removed.
 */
export const commMessageReports = pgTable(
  'comm_message_reports',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    companyId: varchar('company_id', { length: 25 })
      .notNull()
      .references(() => companies.id),
    messageId: varchar('message_id', { length: 25 })
      .notNull()
      .references(() => commMessages.id),
    threadId: varchar('thread_id', { length: 25 })
      .notNull()
      .references(() => commThreads.id),
    senderUserId: varchar('sender_user_id', { length: 25 }).references(() => users.id),
    reporterUserId: varchar('reporter_user_id', { length: 25 })
      .notNull()
      .references(() => users.id),
    reason: varchar('reason', { length: 32 }).notNull(), // spam | harassment | inappropriate | other
    note: text('note'),
    messageType: varchar('message_type', { length: 20 }).notNull(),
    messageBody: text('message_body'),
    status: varchar('status', { length: 16 }).notNull().default('open'), // open | dismissed | removed
    reviewedByUserId: varchar('reviewed_by_user_id', { length: 25 }).references(() => users.id),
    reviewedAt: timestamp('reviewed_at', { withTimezone: false }),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (t) => ({
    uqReporter: uniqueIndex('comm_message_reports_message_reporter_uq').on(
      t.messageId,
      t.reporterUserId,
    ),
    byQueue: index('comm_message_reports_company_status_idx').on(
      t.companyId,
      t.status,
      t.createdAt,
    ),
  }),
);
