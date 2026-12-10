import { describe, expect, it } from 'bun:test';
import { ParcelStatus } from '@/db/schemas/enums';
import { buildWaitingPickupRequest, waitingPickupPaymentFilter } from './use-waiting-pickup-list';

const base = {
  companyId: 'co_1',
  branchId: 'br_1',
  isPickupQueueEnabled: true,
  page: 2,
  pageSize: 20,
  search: '',
  sorting: [{ id: 'bookingCode', desc: true }],
};

describe('waiting pickup request', () => {
  it('queue branches without a search list queued parcels in queue order', () => {
    expect(buildWaitingPickupRequest(base)).toEqual({
      page: 2,
      pageSize: 20,
      search: undefined,
      sort: [{ field: 'pickupQueueNumber', direction: 'asc' }],
      filters: {
        companyId: 'co_1',
        destinationId: 'br_1',
        status: ParcelStatus.AWAITING_PICKUP,
        senderPaid: true,
        hasPickupQueue: true,
      },
    });
  });

  it('a search drops the queue filter and uses the table sort', () => {
    const request = buildWaitingPickupRequest({ ...base, search: '  VX-123 ' });
    expect(request.search).toBe('VX-123');
    expect(request.filters?.hasPickupQueue).toBeUndefined();
    expect(request.sort).toEqual([{ field: 'bookingCode', direction: 'desc' }]);
  });

  it('branches without a pickup queue never send the queue filter', () => {
    const request = buildWaitingPickupRequest({
      ...base,
      isPickupQueueEnabled: false,
      search: 'x',
    });
    expect(request.filters?.hasPickupQueue).toBeUndefined();
  });

  it('lists sender-paid parcels without a search, and cashier-cleared parcels when searching', () => {
    expect(waitingPickupPaymentFilter('')).toEqual({ senderPaid: true });
    expect(waitingPickupPaymentFilter('  ')).toEqual({ senderPaid: true });
    expect(waitingPickupPaymentFilter('VX-1')).toEqual({ cashierCollectionRequired: false });
    const listing = buildWaitingPickupRequest({ ...base, page: 1 }).filters;
    expect(listing).toMatchObject({ senderPaid: true });
    expect(listing).not.toHaveProperty('cashierCollectionRequired');
    const searching = buildWaitingPickupRequest({
      ...base,
      isPickupQueueEnabled: false,
      search: '0240000000',
    }).filters;
    expect(searching).toMatchObject({ cashierCollectionRequired: false });
    expect(searching).not.toHaveProperty('senderPaid');
  });
});
