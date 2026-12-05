import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { db } from '@/db/config';
import { deliveries } from '@/db/schemas';
import { ParcelStatus } from '@/db/schemas/enums';
import { listParcelsRepo } from '@/server/features/shipments/parcel-repositories/parcel-list.repository';
import type { ListParcelsParams } from '@/server/features/shipments/parcels.repository';
import { createParcelListComparisonFixture } from '../utils/parcel-list-comparison-fixture';
import { listParcelsSingleQuery } from '../utils/parcel-list-single-query';

type Fixture = Awaited<ReturnType<typeof createParcelListComparisonFixture>>;
type Filters = Omit<ListParcelsParams, 'limit' | 'offset' | 'companyId'>;

const shelfPicker = (f: Fixture): Filters => ({
  destinationId: f.branchId,
  status: ParcelStatus.AWAITING_PICKUP,
  pickupQueueTodayOnly: true,
  shelfPickerAssignmentOrder: true,
});

const MODES: [string, (f: Fixture) => Filters][] = [
  ['default list', () => ({})],
  ['search by customer name', () => ({ search: 'Shelf customer' })],
  ['search by name snapshot', () => ({ search: 'Snapshot' })],
  ['call-center order', () => ({ callCenterAssignmentOrder: true })],
  [
    'call-center order for one assignee',
    (f) => ({ callCenterAssignmentOrder: true, assignedToUserId: f.newPicker }),
  ],
  [
    'shelf picker, queued only',
    (f) => ({
      ...shelfPicker(f),
      hasPickupQueue: true,
      sort: [{ field: 'pickupQueueNumber', direction: 'asc' }],
    }),
  ],
  ['shelf picker search', (f) => ({ ...shelfPicker(f), search: 'Shelf' })],
  ['shelf picker, assigned to me', (f) => ({ ...shelfPicker(f), shelfPickerUserId: f.oldPicker })],
  ['shelf picker, any assignee', (f) => ({ ...shelfPicker(f), shelfPickerAssigned: true })],
  ['undelivered first search', () => ({ search: 'Shelf', undeliveredFirst: true })],
  [
    'undelivered first, newest first',
    () => ({ undeliveredFirst: true, sort: [{ field: 'createdAt', direction: 'desc' }] }),
  ],
  ['sent date', () => ({ sentDate: '2026-02-03' })],
  ['consignment serial', () => ({ consignmentNumber: '2' })],
  ['consignment code', () => ({ consignmentNumber: 'C-1' })],
  ['returned by rider', () => ({ riderReturnedOnly: true })],
  ['received', () => ({ received: true })],
  ['not received', () => ({ received: false })],
  ['sender paid', () => ({ senderPaid: true })],
  ['payment: paid', () => ({ paymentType: 'paid' })],
  ['payment: to be paid', () => ({ paymentType: 'to_be_paid' })],
  ['payment: partial', () => ({ paymentType: 'partial' })],
  [
    'receiver cashier queue',
    (f) => ({
      destinationId: f.branchId,
      status: ParcelStatus.AWAITING_PICKUP,
      cashierCollectionRequired: true,
      hasPickupQueue: true,
      sort: [{ field: 'pickupQueueNumber', direction: 'asc' }],
    }),
  ],
  [
    'queue number then id',
    () => ({
      sort: [
        { field: 'pickupQueueNumber', direction: 'asc' },
        { field: 'id', direction: 'asc' },
      ],
    }),
  ],
  ['tracking code descending', () => ({ sort: [{ field: 'trackingCode', direction: 'desc' }] })],
];

describe('two-step parcel list matches the single-query list', () => {
  let fixture: Fixture;
  beforeAll(async () => {
    fixture = await createParcelListComparisonFixture();
  });
  afterAll(async () => {
    if (fixture) await fixture.cleanup();
  });
  const params = (filters: Filters, limit: number, offset: number): ListParcelsParams => ({
    companyId: fixture.companyId,
    ...filters,
    limit,
    offset,
  });

  for (const [name, filters] of MODES) {
    test(name, async () => {
      const all = params(filters(fixture), 50, 0);
      const [single, twoStep] = await Promise.all([
        listParcelsSingleQuery(all),
        listParcelsRepo(all),
      ]);
      expect(single.totalRecords).toBeGreaterThan(0);
      expect(twoStep).toEqual(single);
      for (let offset = 0; offset < single.totalRecords; offset += 3) {
        const page = params(filters(fixture), 3, offset);
        expect(await listParcelsRepo(page)).toEqual(await listParcelsSingleQuery(page));
      }
    });
  }

  test('an offset past the last match returns no rows and the same total', async () => {
    const page = params({}, 20, 500);
    const result = await listParcelsRepo(page);
    expect(result.data).toEqual([]);
    expect(result).toEqual(await listParcelsSingleQuery(page));
  });

  test('a parcel with two deliveries keeps one row per delivery across pages', async () => {
    const parcelId = fixture.parcelIds[1]!;
    await db.insert(deliveries).values({
      parcelId,
      status: 'QUEUED',
      dropoffAddress: 'Second address',
      chargePsw: 700,
      createdBy: fixture.actor,
    });
    const filters: Filters = { search: 'Shelf customer' };
    const single = await listParcelsSingleQuery(params(filters, 50, 0));
    const twoStep = await listParcelsRepo(params(filters, 50, 0));
    const key = (row: { id: string; dropoffAddress: string | null }) =>
      `${row.id}|${row.dropoffAddress}`;
    expect(twoStep.totalRecords).toBe(single.totalRecords);
    expect(twoStep.data.map(key).toSorted()).toEqual(single.data.map(key).toSorted());
    expect(twoStep.data.filter((row) => row.id === parcelId)).toHaveLength(2);
    // A page that ends between the two rows shows only the first, as the single query did.
    const first = twoStep.data.findIndex((row) => row.id === parcelId);
    const cut = await listParcelsRepo(params(filters, first + 1, 0));
    expect(cut.data).toHaveLength(first + 1);
    expect(cut.data.filter((row) => row.id === parcelId)).toHaveLength(1);
  });
});
