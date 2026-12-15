import { describe, expect, test } from 'bun:test';
import { PgDialect } from 'drizzle-orm/pg-core';
import { ParcelStatus } from '@/db/schemas/enums';
import type { ListParcelsParams } from '../parcel-repositories/parcel-repository.types';
import { createParcelListContext } from './parcel-list-context';
import { createParcelListOrder } from './parcel-list-order';
import type { ParcelSearchMode } from './parcel-list-search';

function buildWhereClause(filters: Partial<ListParcelsParams>, mode: ParcelSearchMode = 'scan') {
  const params = { limit: 20, offset: 0, ...filters };
  const { whereClause } = createParcelListOrder(
    params,
    createParcelListContext(params),
    new Date(),
    mode,
  );
  return new PgDialect().sqlToQuery(whereClause!);
}

function buildQueueJoin(
  filters: Partial<ListParcelsParams>,
  now = new Date('2026-11-10T12:00:00Z'),
) {
  const params = { limit: 20, offset: 0, ...filters };
  const { pickupQueueJoin } = createParcelListOrder(params, createParcelListContext(params), now);
  return new PgDialect().sqlToQuery(pickupQueueJoin!);
}

describe('parcel list search', () => {
  test('indexed mode uses index-friendly name and phone conditions', () => {
    const query = buildWhereClause({ search: 'Find me' }, 'indexed');
    expect(query.sql).not.toContain('case when');
    expect(query.sql).not.toMatch(/ in \(select/);
    expect(query.sql).toContain('c.booking_telephone ilike');
    expect(query.sql).toContain('btrim("parcels"."sender_name_snapshot") ilike');
    expect(query.sql).toContain('"parcels"."second_receiver_id" = any(array(select');
    expect(query.sql.match(/= any\(array\(select/g)).toHaveLength(9);
  });

  test('matches codes, names and both phone slots without joining customer rows', () => {
    const query = buildWhereClause({ search: 'Find me' });
    for (const fragment of [
      '"parcels"."booking_code" ilike',
      '"parcels"."tracking_code" ilike',
      '"parcels"."return_tag" ilike',
      'btrim("parcels"."sender_name_snapshot") ilike',
      'btrim("parcels"."receiver_name_snapshot") ilike',
      'btrim("parcels"."second_receiver_name_snapshot") ilike',
      '"parcels"."sender_id" = any(array(select search_name.id',
      '"parcels"."sender_id" = any(array(select search_phone.id',
      '"parcels"."receiver_id" = any(array(select search_phone.id',
      '"parcels"."second_receiver_id" = any(array(select search_phone.id',
      'search_phone.telephone2 ilike',
    ]) {
      expect(query.sql).toContain(fragment);
    }
    // Customer lookups run once per query, never once per parcel (see scannedParty).
    expect(query.sql).not.toMatch(/ in \(select/);
    expect(query.sql).toContain('c.booking_telephone ilike');
    expect(query.sql.match(/= any\(array\(select/g)).toHaveLength(9);
    // The search reads only the parcel row; customer aliases belong to the row projection.
    expect(query.sql).not.toMatch(/"(s|r|sr)"\./);
    expect(query.params).toContain('%Find me%');
  });

  test('matches entire sticker and return codes before pagination with pickup filters', () => {
    const query = buildWhereClause({
      companyId: 'company-1',
      destinationId: 'branch-1',
      status: ParcelStatus.AWAITING_PICKUP,
      cashierCollectionRequired: false,
      parcelCode: ' trk-1 ',
    });
    expect(query.sql).toMatch(
      /\("parcels"\."tracking_code" = \$\d+ or "parcels"\."booking_code" = \$\d+ or "parcels"\."return_tag" = \$\d+\)/,
    );
    expect(query.sql).toContain('"parcels"."company_id" =');
    expect(query.sql).toContain('"parcels"."destination_id" =');
    expect(query.sql).toContain('"parcels"."status" =');
    expect(query.sql).toContain('"parcels"."is_deleted" =');
    expect(query.sql).toContain('parcel_storage_waivers');
    expect(query.sql).not.toContain(' ilike ');
    expect(query.params.filter((param) => param === 'trk-1')).toHaveLength(2);
    expect(query.params.filter((param) => param === 'TRK-1')).toHaveLength(1);
  });

  test('limits pickup queue joins to the current server day when requested', () => {
    const dated = buildQueueJoin({ pickupQueueTodayOnly: true, shelfPickerAssignmentOrder: true });
    const awaiting = buildQueueJoin({ status: ParcelStatus.AWAITING_PICKUP });
    const unfiltered = buildQueueJoin({});
    expect(dated.sql).toContain('"pickup_queues"."queue_date" =');
    expect(dated.params).toContain('2026-11-10T00:00:00.000Z');
    expect(awaiting.params).toEqual(dated.params);
    expect(unfiltered.sql).toContain('limit 1');
    expect(unfiltered.sql).not.toContain('"pickup_queues"."queue_date" =');
  });
});
