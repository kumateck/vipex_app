import { expect, test } from 'bun:test';
import { sql } from '@/db/config';
import { ParcelStatus, PaymentMethod } from '@/db/schemas/enums';
import type { ReceivingWorkflowFixture } from '../receiving-workflow-fixture';

const lists = [
  ['/?status=2&', ParcelStatus.IN_TRANSIT],
  ['/shelf-picker?', ParcelStatus.AWAITING_PICKUP],
  ['/call-center?', ParcelStatus.ARRIVED_AT_DESTINATION],
] as const;

export function registerPaymentTabCases(fixture: () => ReceivingWorkflowFixture) {
  test.each(lists)('%s paginates only the selected payment group', async (path, status) => {
    await sql`update parcels set status = ${status}, charge_psw = 5000, planned_tobepaid_psw = 0`;
    await sql`insert into parcels (id, company_id, source_id, destination_id, booking_id, booking_code,
      tracking_code, sender_id, receiver_id, parcel_details, parcel_content, status,
      charge_psw, planned_tobepaid_psw, method)
      values
      ('credit', 'company', 'source', 'destination', 'booking', 'CREDIT', 'TRACK2', 'sender',
        'receiver', 'Box', 'Clothes', ${status}, 5000, 1000, ${PaymentMethod.CREDIT}),
      ('partial', 'company', 'source', 'destination', 'booking', 'PARTIAL', 'TRACK3', 'sender',
        'receiver', 'Box', 'Clothes', ${status}, 5000, 1000, ${PaymentMethod.CASH}),
      ('owing', 'company', 'source', 'destination', 'booking', 'OWING', 'TRACK4', 'sender',
        'receiver', 'Box', 'Clothes', ${status}, 5000, 5000, ${PaymentMethod.CASH})`;
    const get = async (senderPaid: boolean, page: number) => {
      const response = await fixture().request(
        'GET',
        `${path}senderPaid=${senderPaid}&pageSize=1&page=${page}`,
      );
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.meta.totalRecords).toBe(2);
      expect(data.data).toHaveLength(1);
      return data.data[0].id as string;
    };
    expect((await Promise.all([get(true, 1), get(true, 2)])).sort()).toEqual(['credit', 'parcel']);
    expect((await Promise.all([get(false, 1), get(false, 2)])).sort()).toEqual([
      'owing',
      'partial',
    ]);
  });
}
