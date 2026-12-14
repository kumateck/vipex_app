import { expect, test } from 'bun:test';
import { PgDialect } from 'drizzle-orm/pg-core';
import { sql } from '@/db/config';
import {
  parcelSearchCondition,
  type ParcelSearchMode,
} from '@/server/features/shipments/parcel-list/parcel-list-search';

// Reference search using the visible phone for each party directly from the joins.
const joinedSearch = `
  select p.id from parcels p
  left join customers s on p.sender_id = s.id
  left join customers r on p.receiver_id = r.id
  left join customers sr on p.second_receiver_id = sr.id
  where p.booking_code ilike $1 or p.related_staff_name_snapshot ilike $1
    or p.return_tag ilike $1 or p.tracking_code ilike $1
    or coalesce(nullif(btrim(p.sender_name_snapshot), ''), s.fullname, '') ilike $1
    or coalesce(p.booking_phone_overrides->'sender'->>0, s.telephone) ilike $1
    or coalesce(p.booking_phone_overrides->'sender'->>1, s.telephone2) ilike $1
    or coalesce(nullif(btrim(p.receiver_name_snapshot), ''), r.fullname, '') ilike $1
    or coalesce(nullif(btrim(p.second_receiver_name_snapshot), ''), sr.fullname) ilike $1
    or coalesce(p.booking_phone_overrides->'receiver'->>0, r.telephone) ilike $1
    or coalesce(p.booking_phone_overrides->'receiver'->>1, r.telephone2) ilike $1
    or coalesce(p.booking_phone_overrides->'secondReceiver'->>0, sr.telephone) ilike $1
    or coalesce(p.booking_phone_overrides->'secondReceiver'->>1, sr.telephone2) ilike $1
  order by 1`;

const customers = [
  ['c-ama', 'Ama Mensah', '0241111111', null],
  ['c-kofi', 'Kofi Boateng', '0552222222', '0203333333'],
  ['c-yaw', 'Yaw 50% Off_Ltd', '0274444444', null],
  ['c-null-name', null, '0265555555', null],
] as const;

// [id, booking, tracking, returnTag, staff, senderSnap, receiverSnap, secondSnap, sender, receiver, second]
const parcels = [
  ['p1', 'TA1000001A', 'TRK-1', null, null, 'Ama Mensah', 'Kofi', null, 'c-ama', 'c-kofi', null],
  ['p2', 'TA1000002B', 'TRK-2', 'RT-P2', 'Staff Esi', '', '   ', null, 'c-kofi', 'c-ama', null],
  ['p3', 'TA1000003C', 'TRK-3', null, null, 'Other Name', '  Akos  ', '', 'c-ama', null, 'c-yaw'],
  ['p4', 'TA1000004D', 'trk-4', null, null, '', '', null, null, 'c-null-name', 'c-kofi'],
  ['p5', 'TA1000005E', 'TRK-5', null, null, 'Yaw', 'Ama', 'Second Snap', 'c-yaw', 'c-ama', 'c-ama'],
] as const;

const terms = [
  'ama',
  'AMA',
  'mensah',
  'kofi',
  'Akos',
  'akos  ',
  '024',
  '0203',
  '0265',
  '0274',
  '0274444444',
  '0241111111',
  'TRK',
  'trk-4',
  'RT-',
  'staff',
  'Second',
  '50%',
  'Off_',
  '_',
  '%',
  'yaw',
  'zzz',
];

const modes: ParcelSearchMode[] = ['scan', 'indexed'];
const mergedPhoneMatches = new Map([
  ['0274444444', ['p3', 'p5', 'p6', 'p7', 'p8']],
  ['0241111111', ['p1', 'p2', 'p3', 'p5', 'p6', 'p7', 'p8']],
]);

test.each(modes)(
  '%s parcel-only search matches joined search for historical and merged booking phones',
  async (mode) => {
    const dialect = new PgDialect();
    const mismatches: string[] = [];
    let termsWithMatches = 0;
    await sql
      .begin(async (tx) => {
        await tx.unsafe(`create schema search_equivalence_check`);
        await tx.unsafe(`set local search_path = search_equivalence_check`);
        await tx.unsafe(
          `create table customers (id text primary key, fullname text, telephone text, telephone2 text,
          booking_telephone text, booking_telephone2 text)`,
        );
        await tx.unsafe(`create table parcels (id text primary key, booking_code text not null,
        tracking_code text not null, return_tag text, related_staff_name_snapshot text,
        sender_name_snapshot text not null, receiver_name_snapshot text not null,
        second_receiver_name_snapshot text, sender_id text, receiver_id text,
        second_receiver_id text, booking_phone_overrides jsonb)`);
        for (const row of customers) {
          await tx.unsafe(`insert into customers values ($1, $2, $3, $4)`, [...row]);
        }
        for (const row of parcels) {
          await tx.unsafe(
            `insert into parcels values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [...row],
          );
        }
        await tx.unsafe(`
          update customers set booking_telephone = '0274444444', booking_telephone2 = telephone
          where id = 'c-ama'
        `);
        await tx.unsafe(`
          insert into parcels (id, booking_code, tracking_code, sender_name_snapshot,
            receiver_name_snapshot, sender_id, receiver_id, second_receiver_id, booking_phone_overrides)
          values
            ('p6', 'TA1000006F', 'TRK-6', 'Ama Mensah', 'Kofi', 'c-ama', 'c-kofi', null,
              '{"sender":["0274444444","0241111111"]}'),
            ('p7', 'TA1000007G', 'TRK-7', 'Kofi', 'Ama Mensah', 'c-kofi', 'c-ama', null,
              '{"receiver":["0274444444","0241111111"]}'),
            ('p8', 'TA1000008H', 'TRK-8', 'Kofi', 'Kofi', 'c-kofi', 'c-kofi', 'c-ama',
              '{"secondReceiver":["0274444444","0241111111"]}')
        `);
        for (const term of terms) {
          const pattern = `%${term}%`;
          const joined = await tx.unsafe(joinedSearch, [pattern]);
          const rewritten = dialect.sqlToQuery(parcelSearchCondition(term, mode));
          const current = await tx.unsafe(
            `select parcels.id from parcels where ${rewritten.sql} order by 1`,
            rewritten.params as string[],
          );
          const expected = joined.map((row) => row.id).join(',');
          const actualIds = current.map((row) => row.id);
          const actual = actualIds.join(',');
          if (joined.length) termsWithMatches += 1;
          if (expected !== actual)
            mismatches.push(`${term}: expected [${expected}] got [${actual}]`);
          const expectedPhoneMatches = mergedPhoneMatches.get(term);
          if (expectedPhoneMatches) expect(actualIds).toEqual(expectedPhoneMatches);
        }
        throw new Error('rollback');
      })
      .catch((error: unknown) => {
        if (!(error instanceof Error) || error.message !== 'rollback') throw error;
      });
    expect(mismatches).toEqual([]);
    // Guard against a vacuous pass: all but the two no-match terms must match a parcel.
    expect(termsWithMatches).toBeGreaterThanOrEqual(terms.length - 2);
  },
);
