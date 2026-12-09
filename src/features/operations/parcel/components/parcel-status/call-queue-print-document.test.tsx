import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ParcelStatus } from '@/db/schemas/enums';
import { CallQueuePrintDocument } from './call-queue-print-document';

test('prints selected call rows in order with the relevant contacts and call result', () => {
  const first = {
    id: 'first',
    bookingCode: 'BOOKING-2',
    trackingCode: 'TRACK-2',
    parcelDetails: 'Documents',
    receiverName: 'Receiver <name>',
    receiverPhone: '0200000000',
    receiverPhone2: null,
    status: ParcelStatus.ARRIVED_AT_DESTINATION,
    callCenterCalledAt: null,
    destinationName: 'Accra',
    callSender: true,
    senderName: 'Sender',
    senderPhone: '0240000000',
    senderPhone2: null,
  };
  const second = {
    ...first,
    id: 'second',
    bookingCode: 'BOOKING-1',
    callSender: false,
    senderPhone: '0230000000',
  };
  const html = renderToStaticMarkup(
    <CallQueuePrintDocument rows={[first, second]} page={3} selected />,
  );
  expect(html).toContain('Selected calls');
  expect(html.indexOf('BOOKING-2')).toBeLessThan(html.indexOf('BOOKING-1'));
  expect(html).toContain('TRACK-2');
  expect(html).toContain('Receiver &lt;name&gt;');
  expect(html).toContain('0240000000');
  expect(html).not.toContain('0230000000');
  expect(html).toContain('Arrived at Destination');
  expect(html).toContain('Not called');
});
