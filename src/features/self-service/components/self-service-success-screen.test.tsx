import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { SelfServiceSuccessScreen } from './self-service-success-screen';

describe('self-service next booking', () => {
  test('offers New booking with the completed count before the limit', () => {
    const html = renderToStaticMarkup(
      <SelfServiceSuccessScreen branchName="Accra" bookingsCompleted={4} onNewBooking={() => {}} />,
    );
    expect(html).toContain('New booking');
    expect(html).toContain('4 of 5');
    expect(html).not.toContain('Scan the branch QR code again');
  });
  test('requires a rescan after the fifth booking', () => {
    const html = renderToStaticMarkup(
      <SelfServiceSuccessScreen branchName="Accra" bookingsCompleted={5} />,
    );
    expect(html).not.toContain('New booking</button>');
    expect(html).toContain('5 of 5');
    expect(html).toContain('Scan the branch QR code again');
  });
  test('shows the sender cooldown when the quota is reached across scans', () => {
    const html = renderToStaticMarkup(
      <SelfServiceSuccessScreen
        branchName="Accra"
        bookingsCompleted={3}
        bookingCooldownUntil="2026-12-04T15:30:00Z"
      />,
    );
    expect(html).toContain('Wait 15 minutes');
    expect(html).not.toContain('New booking</button>');
  });
  test('lists one booking code per receiver for a multiple-receiver booking', () => {
    const html = renderToStaticMarkup(
      <SelfServiceSuccessScreen
        branchName="Accra"
        bookingsCompleted={1}
        onNewBooking={() => {}}
        parcels={[
          { code: 'draft-one', receiverName: 'Kofi Asante', destinationName: 'Kumasi' },
          { code: 'draft-two', receiverName: 'Esi Boateng', destinationName: 'Takoradi' },
        ]}
      />,
    );
    expect(html).toContain('2 parcels booked');
    // Internal ids are never shown to the customer.
    expect(html).not.toContain('draft-one');
    expect(html).toContain('give the sender phone number');
    expect(html).toContain('Esi Boateng · Takoradi');
    // Each parcel has its own code; there is no group code to quote at the counter.
    expect(html).not.toContain('Group code');
    expect(html).toContain('Book more parcels');
  });
});
