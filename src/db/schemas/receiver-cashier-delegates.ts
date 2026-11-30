import { createId } from '@paralleldrive/cuid2';
import { index, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';
import { users } from './core';
import { cashierSessions } from './shifts';

export const receiverCashierDelegates = pgTable(
  'receiver_cashier_delegates',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    sessionId: varchar('session_id', { length: 25 })
      .notNull()
      .references(() => cashierSessions.id),
    delegateId: varchar('delegate_id', { length: 25 })
      .notNull()
      .references(() => users.id),
    mode: varchar('mode', { length: 12 }).$type<'assist' | 'cover'>().notNull(),
    assignedAt: timestamp('assigned_at').notNull().defaultNow(),
    revokedAt: timestamp('revoked_at'),
  },
  (table) => ({
    bySession: index('receiver_cashier_delegates_session_idx').on(table.sessionId),
    byDelegate: index('receiver_cashier_delegates_user_idx').on(table.delegateId, table.revokedAt),
  }),
);
