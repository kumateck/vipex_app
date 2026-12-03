import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { users } from './core';
import { cashierSessions } from './shifts';
import { customers } from './customers';
import { payments } from './payments';
import { parcels } from './shipments';

export const parcelReturnHandovers = pgTable(
  'parcel_return_handovers',
  {
    parcelId: varchar('parcel_id', { length: 25 })
      .primaryKey()
      .references(() => parcels.id),
    arrivedAt: timestamp('arrived_at', { withTimezone: true }).notNull().defaultNow(),
    arrivedBy: varchar('arrived_by', { length: 25 })
      .notNull()
      .references(() => users.id),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    deliveredBy: varchar('delivered_by', { length: 25 }).references(() => users.id),
    senderId: varchar('sender_id', { length: 25 }).references(() => customers.id),
    signatureImage: text('signature_image'),
    cashierSessionId: varchar('cashier_session_id', { length: 25 }).references(
      () => cashierSessions.id,
    ),
    principalPaymentId: varchar('principal_payment_id', { length: 25 }).references(
      () => payments.id,
    ),
    returnPaymentId: varchar('return_payment_id', { length: 25 }).references(() => payments.id),
  },
  (handover) => [
    check(
      'parcel_return_handover_delivery_check',
      sql`
    (${handover.deliveredAt} IS NULL AND ${handover.deliveredBy} IS NULL AND ${handover.senderId} IS NULL
      AND ${handover.signatureImage} IS NULL AND ${handover.cashierSessionId} IS NULL AND ${handover.principalPaymentId} IS NULL AND ${handover.returnPaymentId} IS NULL)
    OR (${handover.deliveredAt} IS NOT NULL AND ${handover.deliveredBy} IS NOT NULL AND ${handover.senderId} IS NOT NULL
      AND ${handover.signatureImage} IS NOT NULL AND ${handover.deliveredAt} >= ${handover.arrivedAt}
      AND (${handover.cashierSessionId} IS NOT NULL) = (${handover.principalPaymentId} IS NOT NULL OR ${handover.returnPaymentId} IS NOT NULL))
  `,
    ),
  ],
);
