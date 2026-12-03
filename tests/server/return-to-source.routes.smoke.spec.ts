import { describe, expect, test } from 'bun:test';
import { HttpStatus } from '@/server/utils/http-status';
import { http } from '../utils/request';

describe('return to source route', () => {
  test('return list requires authentication', async () => {
    const response = await http('GET', '/v1/shipments/parcels/return-to-source');
    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
  });

  test('sender return routes require authentication', async () => {
    const prefix = '/v1/shipments/parcels';
    const responses = await Promise.all([
      http('GET', `${prefix}/sender-returns?view=cashier`),
      http('POST', `${prefix}/test-parcel/receive-at-source`, {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ returnTag: 'RT-TEST' }),
      }),
      http('POST', `${prefix}/test-parcel/deliver-to-sender`, {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          senderId: 'test-sender',
          senderIdentityVerified: true,
          signatureImage: 'valid-shape',
          view: 'cashier',
          principalPsw: 100,
          returnFeePsw: 0,
        }),
      }),
    ]);
    expect(responses.map((response) => response.status)).toEqual(
      Array(3).fill(HttpStatus.UNAUTHORIZED),
    );
  });

  test('requires authentication', async () => {
    const response = await http(
      'POST',
      '/v1/shipments/parcels/parcel-placeholder/return-to-source',
      {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reason: 'Return requested by destination branch' }),
      },
    );
    expect(response.status).toBe(HttpStatus.UNAUTHORIZED);
  });
});
