import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { branches, companies, locations } from './core';

export const bookingReferenceSettings = pgTable(
  'booking_reference_settings',
  {
    id: smallint('id').primaryKey(),
    enabled: boolean('enabled').notNull().default(false),
    activatedAt: timestamp('activated_at', { withTimezone: true }),
  },
  (t) => [
    check('booking_reference_settings_singleton', sql`${t.id} = 1`),
    check(
      'booking_reference_settings_activation',
      sql`not ${t.enabled} or ${t.activatedAt} is not null`,
    ),
  ],
);

export const bookingLocationPrefixes = pgTable(
  'booking_location_prefixes',
  {
    prefix: varchar('prefix', { length: 3 }).primaryKey(),
    companyId: varchar('company_id', { length: 25 })
      .notNull()
      .references(() => companies.id),
    branchId: varchar('branch_id', { length: 25 })
      .notNull()
      .references(() => branches.id),
    locationId: varchar('location_id', { length: 25 })
      .notNull()
      .references(() => locations.id),
    approvedBy: varchar('approved_by', { length: 25 }).notNull(),
    approvedAt: timestamp('approved_at', { withTimezone: true }).notNull().defaultNow(),
    retiredAt: timestamp('retired_at', { withTimezone: true }),
    retiredBy: varchar('retired_by', { length: 25 }),
  },
  (t) => [
    uniqueIndex('booking_location_prefix_active_uq')
      .on(t.locationId)
      .where(sql`${t.retiredAt} is null`),
    check('booking_location_prefix_format', sql`${t.prefix} ~ '^[A-Z]{3}$'`),
  ],
);

export const bookingReferences = pgTable(
  'booking_references',
  {
    code: text('code').primaryKey(),
    formatVersion: smallint('format_version').notNull(),
    parcelId: varchar('parcel_id', { length: 25 }).unique(),
    companyId: varchar('company_id', { length: 25 }).references(() => companies.id),
    originBranchId: varchar('origin_branch_id', { length: 25 }).references(() => branches.id),
    originLocationId: varchar('origin_location_id', { length: 25 }).references(() => locations.id),
    prefix: varchar('prefix', { length: 3 }).references(() => bookingLocationPrefixes.prefix),
    issuedAt: timestamp('issued_at', { withTimezone: true }),
    claimed: boolean('claimed').notNull().default(false),
  },
  (t) => [
    check(
      'booking_reference_normalized',
      sql`${t.code} <> '' and ${t.code} = upper(regexp_replace(${t.code}, '[[:space:]]+', '', 'g'))`,
    ),
    index('booking_references_prefix_month_idx')
      .on(t.prefix, sql`substr(${t.code}, 4, 1)`)
      .where(sql`${t.formatVersion} = 2`),
    check(
      'booking_reference_version_data',
      sql`(
    (${t.formatVersion} = 1 and ${t.parcelId} is null and ${t.companyId} is null
      and ${t.originBranchId} is null and ${t.originLocationId} is null and ${t.prefix} is null)
    or
    (${t.formatVersion} = 2 and ${t.parcelId} is not null and ${t.companyId} is not null
      and ${t.originBranchId} is not null and ${t.originLocationId} is not null and ${t.prefix} is not null
      and ${t.issuedAt} is not null and ${t.code} ~ '^[A-Z]{3}[1-9OND][0-9]{5}[A-Z]$'
      and left(${t.code}, 3) = ${t.prefix}
      and substr(${t.code}, 4, 1) = substr('123456789OND',
        extract(month from ${t.issuedAt} at time zone 'Africa/Accra')::int, 1))
  )`,
    ),
  ],
);

export const bookingRequests = pgTable(
  'booking_requests',
  {
    companyId: varchar('company_id', { length: 25 })
      .notNull()
      .references(() => companies.id),
    actorId: varchar('actor_id', { length: 25 }).notNull(),
    requestId: varchar('request_id', { length: 64 }).notNull(),
    fingerprint: varchar('fingerprint', { length: 64 }).notNull(),
    result: jsonb('result').$type<{
      bookingId: string;
      parcels: Array<{
        id: string;
        trackingCode: string;
        bookingCode: string;
        chargeExemptCustomerType?: number | null;
        relatedStaffNameSnapshot?: string | null;
      }>;
      payments: Array<{ id: string }>;
    }>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('booking_requests_actor_key_uq').on(t.companyId, t.actorId, t.requestId)],
);
