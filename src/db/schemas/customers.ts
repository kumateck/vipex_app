import {
  pgTable,
  varchar,
  boolean,
  timestamp,
  text,
  index,
  check,
  smallint,
  bigint,
  integer,
  uniqueIndex,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { companies } from './core';
import { CustomerCreditSourceType, CustomerCreditTransactionType, CustomerType } from './enums';
import { createId } from '@paralleldrive/cuid2';

// Customers (company-scoped; no branch linkage)
export const customers = pgTable(
  'customers',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    companyId: varchar('company_id', { length: 25 })
      .notNull()
      .references(() => companies.id),
    fullname: varchar('fullname', { length: 255 }).notNull(),
    telephone: varchar('telephone', { length: 255 }),
    telephone2: varchar('telephone2', { length: 255 }),
    bookingTelephone: varchar('booking_telephone', { length: 10 }),
    bookingTelephone2: varchar('booking_telephone2', { length: 10 }),
    bookingMergedIntoId: varchar('booking_merged_into_id', { length: 25 }).references(
      (): AnyPgColumn => customers.id,
    ),
    address: varchar('address', { length: 255 }),
    email: varchar('email', { length: 255 }),
    // Default receipt delivery choice (physical | sms | whatsapp | email); the
    // last choice made at booking/payment is saved here as the next default.
    receiptDeliveryChannels: text('receipt_delivery_channels')
      .array()
      .notNull()
      .default(sql`'{physical}'::text[]`),
    customerType: smallint('customer_type').notNull().default(CustomerType.INDIVIDUAL),
    creditEligible: boolean('credit_eligible').notNull().default(false),
    creditLimitPsw: bigint('credit_limit_psw', { mode: 'number' }).notNull().default(0),
    paymentTermsDays: integer('payment_terms_days').notNull().default(0),
    isNiaVerified: boolean('is_nia_verified').notNull().default(false),
    loggedToGovernment: boolean('logged_to_government').notNull().default(false),
    isDeleted: boolean('is_deleted').notNull().default(false),
    createdBy: varchar('created_by', { length: 25 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (t) => ({
    idxName: index('customers_fullname_idx').on(t.fullname),
    idxPhone: index('customers_telephone_idx').on(t.telephone),
    idxBookingPhone: index('customers_booking_telephone_idx')
      .on(t.companyId, t.bookingTelephone)
      .where(sql`${t.bookingTelephone} IS NOT NULL`),
    idxBookingPhone2: index('customers_booking_telephone2_idx')
      .on(t.companyId, t.bookingTelephone2)
      .where(sql`${t.bookingTelephone2} IS NOT NULL`),
    validBookingContacts: check(
      'customer_booking_merge_contacts_check',
      sql`(${t.bookingTelephone} IS NULL AND ${t.bookingTelephone2} IS NULL)
        OR (${t.bookingTelephone} IS NOT NULL AND ${t.bookingTelephone2} IS NOT NULL
          AND ${t.bookingTelephone} ~ '^[0-9]{10}$' AND ${t.bookingTelephone2} ~ '^[0-9]{10}$'
          AND ${t.bookingTelephone} <> ${t.bookingTelephone2} AND ${t.bookingMergedIntoId} IS NULL
          AND ${t.customerType} = ${sql.raw(String(CustomerType.BUSINESS))} AND NOT ${t.isDeleted})`,
    ),
    validBookingMergeSource: check(
      'customer_booking_merge_source_check',
      sql`${t.bookingMergedIntoId} IS NULL OR (${t.bookingMergedIntoId} <> ${t.id}
        AND ${t.customerType} = ${sql.raw(String(CustomerType.INDIVIDUAL))} AND NOT ${t.isDeleted})`,
    ),
    uqCompanyTelephoneActive: uniqueIndex('customers_company_telephone_active_uq')
      .on(t.companyId, t.telephone)
      .where(sql`${t.isDeleted} = false AND ${t.telephone} IS NOT NULL`),
    uqCompanyTelephone2Active: uniqueIndex('customers_company_telephone2_active_uq')
      .on(t.companyId, t.telephone2)
      .where(sql`${t.isDeleted} = false AND ${t.telephone2} IS NOT NULL`),
  }),
);

// Cards
export const cards = pgTable('cards', {
  id: varchar('id', { length: 25 })
    .primaryKey()
    .$defaultFn(() => createId()),
  companyId: varchar('company_id', { length: 25 })
    .notNull()
    .references(() => companies.id),
  name: varchar('name', { length: 255 }).notNull(),
  isDeleted: boolean('is_deleted').notNull().default(false),
  createdBy: varchar('created_by', { length: 25 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
});

// Customer Cards
export const customerCards = pgTable('customer_cards', {
  id: varchar('id', { length: 25 })
    .primaryKey()
    .$defaultFn(() => createId()),
  customerId: varchar('customer_id', { length: 25 })
    .notNull()
    .references(() => customers.id),
  cardId: varchar('card_id', { length: 25 })
    .notNull()
    .references(() => cards.id),
  cardNumber: varchar('card_number', { length: 255 }).notNull(),
  frontImageUrl: text('front_image_url'),
  backImageUrl: text('back_image_url'),
  createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: false }).notNull().defaultNow(),
});

// Customer credit ledger
export const customerCreditTransactions = pgTable(
  'customer_credit_transactions',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    companyId: varchar('company_id', { length: 25 })
      .notNull()
      .references(() => companies.id),
    customerId: varchar('customer_id', { length: 25 })
      .notNull()
      .references(() => customers.id),
    sourceType: smallint('source_type').notNull().default(CustomerCreditSourceType.MANUAL),
    transactionType: smallint('transaction_type')
      .notNull()
      .default(CustomerCreditTransactionType.CHARGE),
    referenceId: varchar('reference_id', { length: 255 }),
    signedAmountPsw: bigint('signed_amount_psw', { mode: 'number' }).notNull(),
    notes: varchar('notes', { length: 1000 }),
    createdBy: varchar('created_by', { length: 25 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (t) => ({
    byCustomer: index('customer_credit_transactions_customer_idx').on(t.customerId),
    byCompany: index('customer_credit_transactions_company_idx').on(t.companyId),
    byCreated: index('customer_credit_transactions_created_idx').on(t.createdAt),
    byAdjustmentReference: index('customer_credit_transactions_adjustment_reference_idx')
      .on(t.companyId, t.customerId, t.referenceId)
      .where(sql`${t.transactionType} = 2`),
  }),
);

export const customerCreditAllocations = pgTable(
  'customer_credit_allocations',
  {
    id: varchar('id', { length: 25 })
      .primaryKey()
      .$defaultFn(() => createId()),
    companyId: varchar('company_id', { length: 25 })
      .notNull()
      .references(() => companies.id),
    customerId: varchar('customer_id', { length: 25 })
      .notNull()
      .references(() => customers.id),
    chargeTransactionId: varchar('charge_transaction_id', { length: 25 })
      .notNull()
      .references(() => customerCreditTransactions.id),
    paymentTransactionId: varchar('payment_transaction_id', { length: 25 })
      .notNull()
      .references(() => customerCreditTransactions.id),
    amountPsw: bigint('amount_psw', { mode: 'number' }).notNull(),
    createdBy: varchar('created_by', { length: 25 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: false }).notNull().defaultNow(),
  },
  (t) => ({
    byCustomer: index('customer_credit_allocations_customer_idx').on(t.customerId),
    byCompany: index('customer_credit_allocations_company_idx').on(t.companyId),
    byCharge: index('customer_credit_allocations_charge_idx').on(t.chargeTransactionId),
    byPayment: index('customer_credit_allocations_payment_idx').on(t.paymentTransactionId),
    uniqChargePayment: uniqueIndex('customer_credit_allocations_charge_payment_uq').on(
      t.chargeTransactionId,
      t.paymentTransactionId,
    ),
  }),
);
