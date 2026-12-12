import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ParcelStatus } from '@/db/schemas/enums';
import { receivedRangeLabel, receivedRangeParams } from '../../utils/received-date-range';
import { RECEIVED_NOT_DELIVERED_STATUSES } from './constants';
import { ReceivedNotDeliveredPrintDocument } from './received-not-delivered-print-document';
import { receivedFilterLabel } from './received-not-delivered-print';
import { receivedNotDeliveredFilters } from './use-received-not-delivered-list';

const scope = { companyId: 'company', branchId: 'branch' };

describe('received, not delivered', () => {
  test('covers arrival up to delivery and leaves delivered or closed parcels out', () => {
    expect(RECEIVED_NOT_DELIVERED_STATUSES).toContain(ParcelStatus.ARRIVED_AT_DESTINATION);
    expect(RECEIVED_NOT_DELIVERED_STATUSES).toContain(ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER);
    expect(RECEIVED_NOT_DELIVERED_STATUSES).toContain(ParcelStatus.RETURNED_TO_OFFICE);
    for (const closed of [
      ParcelStatus.DELIVERED_BY_OFFICE,
      ParcelStatus.DELIVERED_AT_HOME,
      ParcelStatus.RETURNED_TO_SENDER,
      ParcelStatus.CANCELLED,
      ParcelStatus.IN_TRANSIT,
    ]) {
      expect(RECEIVED_NOT_DELIVERED_STATUSES).not.toContain(closed);
    }
  });

  test('filters this branch, every open status and no dates by default', () => {
    expect(receivedNotDeliveredFilters(scope)).toEqual({
      companyId: 'company',
      destinationId: 'branch',
      statuses: [...RECEIVED_NOT_DELIVERED_STATUSES],
      receivedFrom: undefined,
      receivedTo: undefined,
    });
  });

  test('narrows to one status and a received range', () => {
    const range = { from: new Date(2026, 11, 1), to: new Date(2026, 11, 10) };
    expect(
      receivedNotDeliveredFilters({ ...scope, status: ParcelStatus.AWAITING_PICKUP, range }),
    ).toMatchObject({
      statuses: [ParcelStatus.AWAITING_PICKUP],
      receivedFrom: '2026-12-01',
      receivedTo: '2026-12-10',
    });
  });

  test('one picked day means that day only', () => {
    expect(receivedRangeParams({ from: new Date(2026, 11, 5) })).toEqual({
      receivedFrom: '2026-12-05',
      receivedTo: '2026-12-05',
    });
    expect(receivedRangeLabel({ from: new Date(2026, 11, 5) })).toBe('Received 05/12/2026');
    expect(receivedRangeLabel(undefined)).toBe('');
  });

  test('prints each parcel with received date, days waiting and current status', () => {
    const html = renderToStaticMarkup(
      <ReceivedNotDeliveredPrintDocument
        rows={[
          {
            id: 'p1',
            bookingCode: 'BK-1',
            trackingCode: 'TR-1',
            parcelDetails: 'Shoes',
            receiverName: 'Ama',
            receiverPhone: '0240000000',
            receiverPhone2: null,
            status: ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER,
            receivedAt: '2026-12-01T09:00:00.000Z',
            ageingDays: 10,
            destinationName: 'Accra',
          },
        ]}
        filterLabel={receivedFilterLabel(undefined, {
          from: new Date(2026, 11, 1),
          to: new Date(2026, 11, 10),
        })}
        truncated={false}
      />,
    );
    expect(html).toContain('Received, Not Delivered');
    expect(html).toContain(
      'Accra · Received 01/12/2026 – 10/12/2026 · All not delivered · 1 parcels',
    );
    expect(html).toContain('BK-1');
    expect(html).toContain('10 days');
    expect(html).toContain('Rider Given Parcel To Customer');
  });
});
