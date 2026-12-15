import {
  pgTable,
  varchar,
  boolean,
  timestamp,
  bigint,
  index,
  uniqueIndex,
  smallint,
  jsonb,
  check,
} from 'drizzle-orm/pg-core';
import { companies, branches, users, locations } from '../core';
import { receivingOffices } from '../receiving-offices';
import { customers, cards } from '../customers';
import { employees } from '../hr';
import { sql } from 'drizzle-orm';
import { ParcelStatus, PaymentMethod } from '../enums';
import { createId } from '@paralleldrive/cuid2';
import type { DeliveryConfirmationSnapshot } from '@/shared/shipments/delivery-confirmation-snapshot';

import type { CallCenterAttempt } from '@/shared/shipments/call-center-attempt';
import type { PendingReceiverHandover } from '@/shared/shipments/pending-receiver-handover';

// Bookings: pure header (no destinationId, invoice, paymentMode, actionType)
// id is UUID primary key; parcels link via bookingId
export const bookings = pgTable(
  'bookings',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    companyId: varchar('company_id', { length: 25 })
      .notNull()
      .references(() => companies.id),
    sourceId: varchar('source_id', { length: 25 })
      .notNull()
      .references(() => branches.id),
    createdBy: varchar('created_by', { length: 25 })
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
    cashierSessionId: varchar('cashier_session_id', { length: 25 }),
  },
  (t) => ({ byCreated: index('bookings_created_idx').on(t.createdAt) }),
);

// Parcels: trackingCode (QR) + bookingCode (human visible); payment method stored as smallint
export const parcels = pgTable(
  'parcels',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    companyId: varchar('company_id', { length: 25 })
      .notNull()
      .references(() => companies.id),
    sourceId: varchar('source_id', { length: 25 })
      .notNull()
      .references(() => branches.id),
    sourceLocationId: varchar('source_location_id', { length: 25 }).references(() => locations.id),
    destinationId: varchar('destination_id', { length: 25 })
      .notNull()
      .references(() => branches.id),

    bookingId: varchar('booking_id', { length: 25 })
      .notNull()
      .references(() => bookings.id),
    bookingCode: varchar('booking_code', { length: 255 }).notNull(),
    trackingCode: varchar('tracking_code', { length: 255 }).notNull(),
    returnTag: varchar('return_tag', { length: 28 }),
    returnChargePsw: bigint('return_charge_psw', { mode: 'number' }).notNull().default(0),

    senderId: varchar('sender_id', { length: 25 })
      .notNull()
      .references(() => customers.id),
    senderNameSnapshot: varchar('sender_name_snapshot', { length: 255 }).notNull().default(''),
    receiverId: varchar('receiver_id', { length: 25 })
      .notNull()
      .references(() => customers.id),
    receiverNameSnapshot: varchar('receiver_name_snapshot', { length: 255 }).notNull().default(''),
    secondReceiverId: varchar('second_receiver_id', { length: 25 }).references(() => customers.id),
    bookingPhoneOverrides:
      jsonb('booking_phone_overrides').$type<
        Partial<Record<'sender' | 'receiver' | 'secondReceiver', [string, string]>>
      >(),
    secondReceiverNameSnapshot: varchar('second_receiver_name_snapshot', { length: 255 }),
    deliveryConfirmationSnapshot: jsonb(
      'delivery_confirmation_snapshot',
    ).$type<DeliveryConfirmationSnapshot>(),

    pendingReceiverHandover: jsonb('pending_receiver_handover').$type<PendingReceiverHandover>(),

    status: smallint('status').notNull().default(ParcelStatus.CREATED),
    parcelDetails: varchar('parcel_details', { length: 255 }).notNull(),
    parcelContent: varchar('parcel_content', { length: 255 }).notNull(),
    handoverNote: varchar('handover_note', { length: 1000 }),
    handoverNoteClearedAt: timestamp('handover_note_cleared_at', { withTimezone: false }),

    // bigint defaults via SQL literal
    parcelValuePsw: bigint('parcel_value_psw', { mode: 'number' })
      .notNull()
      .default(sql`0`),
    chargeExemptCustomerType: smallint('charge_exempt_customer_type'),
    relatedStaffId: varchar('related_staff_id', { length: 25 }).references(() => employees.id),
    relatedStaffNameSnapshot: varchar('related_staff_name_snapshot', { length: 255 }),
    chargePsw: bigint('charge_psw', { mode: 'number' })
      .notNull()
      .default(sql`0`),

    cardId: varchar('card_id', { length: 25 }).references(() => cards.id),
    cardNumber: varchar('card_number', { length: 255 }),
    secondCardId: varchar('second_card_id', { length: 25 }).references(() => cards.id),
    secondCardNumber: varchar('second_card_number', { length: 255 }),

    pickupLocationId: varchar('pickup_location_id', { length: 25 }).references(() => locations.id),

    receivingOfficeId: varchar('receiving_office_id', { length: 25 }).references(
      () => receivingOffices.id,
    ),

    plannedToBePaidPsw: bigint('planned_tobepaid_psw', { mode: 'number' })
      .notNull()
      .default(sql`0`),

    method: smallint('method').notNull().default(PaymentMethod.CASH),

    callCenterAssignedToUserId: varchar('call_center_assigned_to_user_id', {
      length: 25,
    }).references(() => users.id),
    callCenterAttempt: jsonb('call_center_attempt').$type<CallCenterAttempt>(),
    callCenterCalledAt: timestamp('call_center_called_at', { withTimezone: false }),
    shelfPickerStaffId: varchar('shelf_picker_staff_id', { length: 25 }).references(() => users.id),
    taxReportConfirmation: boolean('tax_report_confirmation').notNull().default(false),
    callSender: boolean('call_sender').notNull().default(false),
    homeDeliveryRequested: boolean('home_delivery_requested').notNull().default(false),
    isDeleted: boolean('is_deleted').notNull().default(false),
    deletedBy: varchar('deleted_by', { length: 25 }).references(() => users.id),
    deletedAt: timestamp('deleted_at', { withTimezone: false }),
    deleteReason: varchar('delete_reason', { length: 1000 }),

    createdBy: varchar('created_by', { length: 25 }),
    chargeAgentUserId: varchar('charge_agent_user_id', { length: 25 }).references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    processedBy: varchar('processed_by', { length: 25 }).references(() => users.id),
    receivedBy: varchar('received_by', { length: 25 }),
    receivedAt: timestamp('received_at', { withTimezone: false }),
    confirmedBy: varchar('confirmed_by', { length: 25 }),
    confirmedAt: timestamp('confirmed_at', { withTimezone: false }),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
    cashierSessionId: varchar('cashier_session_id', { length: 25 }),
  },
  (t) => ({
    byBookingId: index('parcels_booking_id_idx').on(t.bookingId),
    pendingReceiverHandoverIndex: index('parcels_pending_receiver_handover_idx')
      .on(t.companyId, t.destinationId, t.id)
      .where(sql`${t.pendingReceiverHandover} is not null`),
    pendingReceiverHandoverCheck: check(
      'parcels_pending_receiver_handover_check',
      sql`${t.pendingReceiverHandover} is null or (
        ${t.status} = ${sql.raw(String(ParcelStatus.AWAITING_PICKUP))} and ${t.confirmedAt} is null and not ${t.isDeleted}
        and (${t.pendingReceiverHandover}->>'companyId') is not distinct from ${t.companyId}
        and (${t.pendingReceiverHandover}->>'branchId') is not distinct from ${t.destinationId}
        and (${t.pendingReceiverHandover}->>'receiverId') is not distinct from ${t.receiverId}
        and (${t.pendingReceiverHandover}->>'collectorId') is not distinct from
          (case when ${t.pendingReceiverHandover}->>'handoverTarget' = 'second' then ${t.secondReceiverId} else ${t.receiverId} end)
      )`,
    ),
    byBookingCode: index('parcels_booking_code_idx').on(t.bookingCode),
    byReturnTag: uniqueIndex('parcels_return_tag_uq').on(t.returnTag),
    uqTrackingPerCompany: uniqueIndex('parcels_company_tracking_uq').on(
      t.companyId,
      t.trackingCode,
    ),
    bySender: index('parcels_sender_idx').on(t.senderId),
    byReceiver: index('parcels_receiver_idx').on(t.receiverId),
    byStatus: index('parcels_status_idx').on(t.status),
    byCashierSession: index('parcels_cashier_session_idx').on(t.cashierSessionId),
    byReceivingOffice: index('parcels_receiving_office_idx')
      .on(t.receivingOfficeId)
      .where(sql`${t.receivingOfficeId} is not null`),
    byCompanyDestinationStatus: index('parcels_company_destination_status_idx').on(
      t.companyId,
      t.destinationId,
      t.status,
    ),
  }),
);
